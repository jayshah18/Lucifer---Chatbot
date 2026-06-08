from datetime import datetime, timezone
from config.supabase import supabase


def create_brief(session_id, fields):
    fields["session_id"] = session_id
    res = supabase.table("video_briefs").insert(fields).execute()
    return res.data[0]


def update_brief(session_id, fields):
    fields["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = (
        supabase.table("video_briefs")
        .update(fields)
        .eq("session_id", session_id)
        .execute()
    )
    return res.data[0] if res.data else None


def get_brief(session_id):
    res = (
        supabase.table("video_briefs")
        .select("*")
        .eq("session_id", session_id)
        .single()
        .execute()
    )
    return res.data