from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

ROOT = Path(__file__).parent


class PortfolioServer(ThreadingHTTPServer):
  # The browser can request the whole skill logo grid at once.
  request_queue_size = 64


class PortfolioHandler(SimpleHTTPRequestHandler):
  protocol_version = "HTTP/1.1"

  def end_headers(self):
    # Revalidate the local UI on each visit, while keeping images and fonts cached.
    if self.path.partition("?")[0].endswith(("/", ".html", ".js", ".css")):
      self.send_header("Cache-Control", "no-cache")
    super().end_headers()

  # Serve files from the repository root where index.html lives.
  def __init__(self, *args, **kwargs):
    super().__init__(*args, directory=str(ROOT), **kwargs)


def run():
  port = int(os.getenv("PORT", "8000"))
  host = os.getenv("HOST", "127.0.0.1")
  server = PortfolioServer((host, port), PortfolioHandler)
  print(f"Serving portfolio at http://{host}:{port}")
  try:
    server.serve_forever()
  except KeyboardInterrupt:
    print("\nServer stopped")


if __name__ == "__main__":
  run()
