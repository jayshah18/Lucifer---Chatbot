import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

# Create the Gemini client using your API key.
client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

# The model to use everywhere (change in ONE place, like before).
GEMINI_MODEL = "gemini-3.1-flash-lite"