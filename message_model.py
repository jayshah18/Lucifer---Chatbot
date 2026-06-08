from config.supabase import supabase


def add_message(session_id, role, content, field_key=None, is_flagged=False):
    supabase.table("messages").insert({
        "session_id": session_id,
        "role": role,
        "content": content,
        "field_key": field_key,
        "is_flagged": is_flagged,
    }).execute()

def get_messages(session_id, limit=20):
    res = (
        supabase.table("messages")
        .select("role, content")
        .eq("session_id", session_id)
        .order("created_at", desc=False)
        .limit(limit)
        .execute()
    )
    return res.data or []