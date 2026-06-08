from datetime import datetime, timezone
from config.supabase import supabase


def create_session():
    res = (
        supabase.table("sessions")
        .insert({"status": "in_progress", "current_field": "brief"})
        .execute()
    )
    return res.data[0]


def get_session(session_id):
    res = supabase.table("sessions").select("*").eq("id", session_id).single().execute()
    return res.data


def update_session(session_id, fields):
    fields["updated_at"] = datetime.now(timezone.utc).isoformat()
    res = (
        supabase.table("sessions")
        .update(fields)
        .eq("id", session_id)
        .execute()
    )
    return res.data[0] if res.data else None