import json
import time
from config.gemini import client, GEMINI_MODEL
from config.prompts import LUCIFER_SYSTEM, brief_prompt, validate_prompt
from google.genai import types

def ask_gemini_json(prompt, system_instruction=None, history=None, attempt=1):
    try:
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.4,
        )
        if system_instruction:
            config.system_instruction = system_instruction

        # Build the full input: prior conversation + the new instruction.
        contents = ""
        if history:
            convo = "\n".join(
                f"{'User' if m['role'] == 'user' else 'Lucifer'}: {m['content']}"
                for m in history
            )
            contents += f"--- Conversation so far ---\n{convo}\n\n--- Now do this ---\n"
        contents += prompt

        res = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=contents,
            config=config,
        )
        text = (res.text or "").strip()
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            clean = text.replace("```json", "").replace("```", "").strip()
            return json.loads(clean)
    except Exception as err:
        msg = str(err)
        is_overload = "503" in msg or "UNAVAILABLE" in msg
        if is_overload and attempt < 3:
            time.sleep(attempt * 1.5)
            return ask_gemini_json(prompt, system_instruction, history, attempt + 1)
        raise


def extract_brief(brief_text, strikes=0, history=None):
    return ask_gemini_json(brief_prompt(brief_text, strikes), LUCIFER_SYSTEM, history)


def validate_answer(field, user_message):
    return ask_gemini_json(validate_prompt(field, user_message), LUCIFER_SYSTEM)