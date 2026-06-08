import os
import time
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename

from models.session_model import create_session, get_session, update_session
from models.brief_model import get_brief, update_brief
from models.message_model import add_message
from services.conversation_service import handle_brief, handle_answer, advance, question_for
from services.gemini_service import validate_answer  # noqa (kept for future typed fields)
from services.pdf_service import extract_pdf_text

# Create the Blueprint (like express.Router()).
bp = Blueprint("lucifer", __name__)

UPLOADS = os.path.join(os.path.dirname(__file__), "..", "uploads")


def _save_file(file, subfolder):
    folder = os.path.join(UPLOADS, subfolder)
    os.makedirs(folder, exist_ok=True)
    name = f"{int(time.time() * 1000)}-{secure_filename(file.filename)}"
    path = os.path.join(folder, name)
    file.save(path)
    return name


# ---- Start a new chat session ----
@bp.route("/sessions", methods=["POST"])
def start_session():
    try:
        session = create_session()
        return jsonify({
            "session_id": session["id"],
            "message": "Hi, I'm Lucifer 😈 — your AI ad strategist. Describe your product and the ad you want to make, and I'll take it from there.",
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Send a message (brief or an answer) ----
@bp.route("/sessions/<session_id>/messages", methods=["POST"])
def post_message(session_id):
    try:
        session = get_session(session_id)
        body = request.json or {}
        text = body.get("text")
        value = body.get("value")

        if session["current_field"] == "brief":
            return jsonify(handle_brief(session, text))
        return jsonify(handle_answer(session, text, value))
    except Exception as e:
        msg = str(e)
        if "503" in msg or "UNAVAILABLE" in msg or "429" in msg:
            return jsonify({"retry": True, "message": "😅 My brain's a bit busy right now. Please try again in a few seconds."}), 503
        return jsonify({"error": msg}), 500


# ---- Brief that may include a PDF + optional text ----
@bp.route("/sessions/<session_id>/brief-with-pdf", methods=["POST"])
def brief_with_pdf(session_id):
    try:
        session = get_session(session_id)
        typed_text = (request.form.get("text") or "").strip()

        pdf_text = ""
        pdf_note = ""
        file = request.files.get("file")
        if file:
            name = _save_file(file, "pdfs")
            try:
                pdf_text = extract_pdf_text(os.path.join(UPLOADS, "pdfs", name))
            except Exception:
                return jsonify({
                    "done": False, "field_key": "brief", "field_type": "brief",
                    "needsBrief": True,
                    "message": "I couldn't read that PDF. Try a text-based PDF, or just type your brief.",
                })
            pdf_note = f"[attached PDF: {file.filename}]"
        
        if pdf_text:
            add_message(session_id, "user", f"[PDF content for reference]\n{pdf_text}", "brief")
        
        combined = typed_text
        if pdf_text:
            combined = (typed_text + "\n\n--- Content from attached PDF ---\n" + pdf_text).strip()

        if not combined:
            return jsonify({"error": "Send some text or a PDF."}), 400

        return jsonify(handle_brief(session, combined, pdf_note))
    except Exception as e:
        msg = str(e)
        if "503" in msg or "UNAVAILABLE" in msg or "429" in msg:
            return jsonify({"retry": True, "message": "😅 My brain's a bit busy right now. Please try again in a few seconds."}), 503
        return jsonify({"error": msg}), 500


# ---- Upload the brand logo (advances the chat) ----
@bp.route("/sessions/<session_id>/upload-logo", methods=["POST"])
def upload_logo(session_id):
    try:
        session = get_session(session_id)
        file = request.files["file"]
        name = _save_file(file, "logos")
        url = f"/uploads/logos/{name}"
        update_brief(session_id, {"brand_outro_logo_url": url})
        add_message(session_id, "user", f"[uploaded logo: {name}]", "brand_outro_logo_url")
        nxt = advance(session)
        return jsonify({"ok": True, "url": url, "next": nxt})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Upload a source video (repeatable) ----
@bp.route("/sessions/<session_id>/upload-video", methods=["POST"])
def upload_video(session_id):
    try:
        file = request.files["file"]
        name = _save_file(file, "videos")
        url = f"/uploads/videos/{name}"
        brief = get_brief(session_id)
        videos = brief.get("source_videos") or []
        videos.append({"url": url, "name": file.filename})
        update_brief(session_id, {"source_videos": videos})
        return jsonify({"ok": True, "url": url, "count": len(videos)})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Remove a video (Edit panel) ----
@bp.route("/briefs/<session_id>/remove-video", methods=["POST"])
def remove_video(session_id):
    try:
        url = (request.json or {}).get("url")
        brief = get_brief(session_id)
        videos = [v for v in (brief.get("source_videos") or []) if v.get("url") != url]
        updated = update_brief(session_id, {"source_videos": videos})
        return jsonify({"ok": True, "brief": updated})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Complete the session ----
@bp.route("/sessions/<session_id>/complete", methods=["POST"])
def complete(session_id):
    try:
        session = get_session(session_id)
        update_session(session["id"], {"current_field": "complete", "status": "completed"})
        b = get_brief(session["id"])
        yn = lambda v: "Yes" if v else "No"
        video_count = len(b.get("source_videos") or [])
        summary = (
            "✅ Your ad brief is complete! Here's everything:\n\n"
            f"🏷️ Product name: {b.get('product_name') or '-'}\n"
            f"📝 Summary: {b.get('brief_summary') or '-'}\n"
            f"📌 Selling point: {b.get('selling_point') or '-'}\n"
            f"🎯 Goals: {b.get('goals_outcomes') or '-'}\n"
            f"😣 Pain points: {b.get('customer_pain_points') or '-'}\n\n"
            f"🎙️ AI voice-over: {yn(b.get('ai_voiceover_enabled'))}\n"
            f"🎞️ Synthetic clip: {yn(b.get('synthetic_clip_enabled'))}\n"
            f"📐 Aspect ratio: {b.get('aspect_ratio') or '-'}\n"
            f"⏩ Speed: {b.get('speed') or '-'}\n"
            f"💬 Auto captions: {yn(b.get('auto_captions'))}\n"
            f"🎵 Background music: {yn(b.get('background_music'))}\n"
            f"🖼️ Brand logo: {'uploaded' if b.get('brand_outro_logo_url') else 'none'}\n"
            f"🎬 Videos uploaded: {video_count}"
        )
        return jsonify({"done": True, "message": summary, "brief": b})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Get a brief ----
@bp.route("/briefs/<session_id>", methods=["GET"])
def get_brief_route(session_id):
    try:
        return jsonify(get_brief(session_id))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Update brief fields (Edit panel) ----
EDITABLE_FIELDS = [
    "product_name", "brief_summary", "selling_point", "goals_outcomes",
    "customer_pain_points", "ai_voiceover_enabled", "ai_voiceover_details",
    "synthetic_clip_enabled", "synthetic_clip_details", "aspect_ratio",
    "speed", "auto_captions", "background_music",
]


@bp.route("/briefs/<session_id>", methods=["PATCH"])
def patch_brief(session_id):
    try:
        body = request.json or {}
        updates = {k: body[k] for k in EDITABLE_FIELDS if k in body}
        if not updates:
            return jsonify({"error": "No valid fields to update."}), 400
        brief = update_brief(session_id, updates)
        return jsonify({"ok": True, "brief": brief})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- History list ----
@bp.route("/history", methods=["GET"])
def history():
    try:
        from config.supabase import supabase
        res = (
            supabase.table("sessions")
            .select("id, status, created_at, video_briefs(product_name, brief_summary)")
            .order("created_at", desc=True)
            .limit(50)
            .execute()
        )
        items = []
        for s in res.data or []:
            vb = s.get("video_briefs")
            b = vb[0] if isinstance(vb, list) and vb else (vb or {})
            items.append({
                "session_id": s["id"],
                "status": s["status"],
                "product_name": b.get("product_name") if b else None,
                "brief_summary": b.get("brief_summary") if b else None,
                "created_at": s["created_at"],
            })
        return jsonify(items)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Delete a session ----
@bp.route("/history/<session_id>", methods=["DELETE"])
def delete_history(session_id):
    try:
        from config.supabase import supabase
        supabase.table("sessions").delete().eq("id", session_id).execute()
        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Confirm a flagged answer ----
@bp.route("/sessions/<session_id>/confirm", methods=["POST"])
def confirm(session_id):
    try:
        session = get_session(session_id)
        value = (request.json or {}).get("value")
        field_key = session["current_field"]
        update_brief(session_id, {field_key: value})
        return jsonify(advance(session))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ---- Session state (resume) ----
@bp.route("/sessions/<session_id>/state", methods=["GET"])
def session_state(session_id):
    try:
        from config.supabase import supabase
        session = get_session(session_id)
        msgs_res = (
            supabase.table("messages")
            .select("role, content, created_at")
            .eq("session_id", session_id)
            .order("created_at", desc=False)
            .execute()
        )
        current = session["current_field"]
        completed = session["status"] == "completed" or current == "complete"

        ui = {"field_type": None, "options": None, "field_key": current, "question": None}
        if not completed:
            if current == "brief":
                ui = {"field_type": "brief", "options": None, "field_key": "brief",
                      "question": "Let's continue! Describe your product and the ad you want to make."}
            else:
                q = question_for(current)
                ui = {"field_type": q["field_type"], "options": q.get("options"),
                      "field_key": current, "question": q["message"]}

        return jsonify({
            "session_id": session["id"],
            "status": session["status"],
            "completed": completed,
            "messages": [{"role": m["role"], "text": m["content"]} for m in (msgs_res.data or [])],
            **ui,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500