from config.fields import FIELDS, get_field, get_next_field_key
from services.gemini_service import extract_brief, validate_answer
from models.brief_model import create_brief, update_brief
from models.session_model import update_session
from models.message_model import add_message, get_messages

def question_for(field_key):
    if field_key == "complete":
        return {"done": True, "message": "That's everything! Your ad brief is complete. 🎬"}
    field = get_field(field_key)
    return {
        "done": False,
        "field_key": field["key"],
        "field_type": field["type"],
        "options": field.get("options"),
        "message": field["question"],
    }


def handle_brief(session, brief_text, display_text=None):
    add_message(session["id"], "user", display_text or brief_text, "brief")

    strikes = session.get("off_topic_count") or 0
    history = get_messages(session["id"])
    result = extract_brief(brief_text, strikes, history)

    # Not a brief yet → Lucifer still replies helpfully.
    if not result.get("is_valid_brief"):
        new_strikes = min(strikes + 1, 3) if result.get("is_gibberish") else 0
        update_session(session["id"], {"off_topic_count": new_strikes})
        reply = result.get("reply") or "Tell me about the product you'd like to advertise."
        add_message(session["id"], "assistant", reply, "brief", True)
        return {"done": False, "field_key": "brief", "field_type": "brief",
                "needsBrief": True, "message": reply}

    # Valid brief → reset and save the extracted fields.
    update_session(session["id"], {"off_topic_count": 0})
    create_brief(session["id"], {
        "raw_brief": brief_text,
        "brief_summary": result.get("brief_summary"),
        "product_name": result.get("product_name"),
        "selling_point": result.get("selling_point"),
        "goals_outcomes": result.get("goals_outcomes"),
        "customer_pain_points": result.get("customer_pain_points"),
    })

    first_key = FIELDS[0]["key"]
    update_session(session["id"], {"current_field": first_key})

    coaching = "\n".join(f"• {c}" for c in (result.get("coaching") or []))
    recap = (
        "Here's what I understood:\n\n"
        f"📝 Summary: {result.get('brief_summary')}\n\n"
        f"🏷️ Product name: {result.get('product_name')}\n"
        f"📌 Selling point: {result.get('selling_point')}\n"
        f"🎯 Goals: {result.get('goals_outcomes')}\n"
        f"😣 Pain points: {result.get('customer_pain_points')}\n\n"
        f"💡 Tips to strengthen your ad:\n{coaching}"
    )
    add_message(session["id"], "assistant", recap, "brief")

    nxt = question_for(first_key)
    nxt["recap"] = recap
    return nxt


def advance(session):
    next_key = get_next_field_key(session["current_field"])
    update_session(session["id"], {
        "current_field": next_key,
        "status": "completed" if next_key == "complete" else "in_progress",
    })
    nxt = question_for(next_key)
    if not nxt["done"]:
        add_message(session["id"], "assistant", nxt["message"], next_key)
    return nxt


def handle_answer(session, user_message, provided_value):
    current_key = session["current_field"]
    field = get_field(current_key)
    if not field:
        raise Exception("Unknown current field: " + str(current_key))

    add_message(session["id"], "user", user_message if user_message is not None else str(provided_value), current_key)

    value_to_store = provided_value

    if field.get("aiValidate"):
        check = validate_answer(field, user_message)
        if not check.get("on_topic"):
            alert = f'Hmm, that doesn\'t look like a valid answer for "{field["label"]}". {check.get("reason", "")} Proceed anyway, or re-enter?'
            add_message(session["id"], "assistant", alert, current_key, True)
            return {"flagged": True, "field_key": current_key, "message": alert}
        value_to_store = check.get("extracted_value")

    update_brief(session["id"], {field["key"]: value_to_store})
    return advance(session)