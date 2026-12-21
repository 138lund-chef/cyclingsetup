"""Local extensionless-page preview; no production deployment."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,sys
os.chdir(Path(__file__).resolve().parents[1]/"dist")
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,p):
        v=super().translate_path(p)
        if not os.path.exists(v) and os.path.isfile(v+".html"):return v+".html"
        return v
port=int(sys.argv[1]) if len(sys.argv)>1 else 8790
ThreadingHTTPServer(("127.0.0.1",port),Handler).serve_forever()
