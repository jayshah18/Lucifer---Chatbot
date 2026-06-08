# The guided questions Lucifer asks AFTER auto-extracting the brief.
# Order matters — this list IS the conversation's state machine.

FIELDS = [
    {"key": "ai_voiceover_enabled", "label": "AI voice-over", "type": "choice",
     "question": "Do you want an AI voice-over narrating the ad?",
     "options": [{"label": "Yes", "value": True}, {"label": "No / Skip", "value": False}]},

    {"key": "synthetic_clip_enabled", "label": "Synthetic clip", "type": "choice",
     "question": "Should we include an AI-generated synthetic clip?",
     "options": [{"label": "Yes", "value": True}, {"label": "No / Skip", "value": False}]},

    {"key": "aspect_ratio", "label": "Aspect ratio", "type": "choice",
     "question": "Which video format do you want?",
     "options": [{"label": "Vertical (9:16)", "value": "vertical"},
                 {"label": "Horizontal (16:9)", "value": "horizontal"}]},

    {"key": "speed", "label": "Speed", "type": "choice",
     "question": "What playback speed should the ad use?",
     "options": [{"label": "Normal", "value": "normal"},
                 {"label": "5% Faster", "value": "faster_5"}]},

    {"key": "auto_captions", "label": "Auto captions", "type": "choice",
     "question": "Do you want auto-generated captions on screen?",
     "options": [{"label": "Yes", "value": True}, {"label": "No", "value": False}]},

    {"key": "background_music", "label": "Background music", "type": "choice",
     "question": "Should the ad have background music?",
     "options": [{"label": "Yes", "value": True}, {"label": "No", "value": False}]},

    {"key": "brand_outro_logo_url", "label": "Brand outro logo", "type": "upload_logo",
     "question": "Please upload your brand logo — it'll appear in the last 1–3 seconds of the video."},

    {"key": "source_videos", "label": "Source videos", "type": "upload_video",
     "question": "Finally, upload any video clips you want used in the ad. Add more than one if you like, then tell me when you're done."},
]


def get_field(key):
    for f in FIELDS:
        if f["key"] == key:
            return f
    return None


def get_next_field_key(current_key):
    keys = [f["key"] for f in FIELDS]
    if current_key not in keys:
        return FIELDS[0]["key"]          # coming from the brief → first question
    idx = keys.index(current_key)
    if idx + 1 >= len(keys):
        return "complete"
    return keys[idx + 1]