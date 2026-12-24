"""A tiny daily database query, so the free Supabase project is not paused as inactive."""
import urllib.request

# Public values, the same ones the web app ships with.
URL = "https://oymqprpzwumyhoqleukx.supabase.co/rest/v1/rpc/keep_awake"
KEY = "sb_publishable_x59ecqeSnOXTLM8Saw4x4g_64eXmjR6"

def ping():
    request = urllib.request.Request(
        URL, data=b"{}", headers={"apikey": KEY, "Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.status
