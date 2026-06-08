import os
from dotenv import load_dotenv
from supabase import create_client

# Load the keys from .env into the environment.
load_dotenv()

# Create one shared Supabase client the whole app will reuse.
supabase = create_client(
    os.environ.get("SUPABASE_URL"),
    os.environ.get("SUPABASE_SECRET_KEY"),
)