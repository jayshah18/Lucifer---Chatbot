import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from routes.lucifer_routes import bp as lucifer_bp

app = Flask(__name__)
CORS(app)

# Mount all the routes under /api (like app.use("/api", routes) in Express).
app.register_blueprint(lucifer_bp, url_prefix="/api")

UPLOADS = os.path.join(os.path.dirname(__file__), "uploads")


# Serve uploaded files (like express.static for /uploads).
@app.route("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(UPLOADS, filename)


@app.route("/")
def home():
    return "Lucifer Flask backend is alive!"


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "message": "Lucifer Flask backend is healthy"})


if __name__ == "__main__":
    app.run(port=5000, debug=True)