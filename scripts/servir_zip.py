"""Servir une seule archive avec l’en-tête HTTP de téléchargement."""

import argparse
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfileobj
from urllib.parse import quote, urlsplit
from zipfile import ZipFile, is_zipfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    archive = args.archive.resolve()
    if archive.suffix.lower() != ".zip" or not is_zipfile(archive):
        parser.error("Indiquez le fichier ZIP à servir.")
    with ZipFile(archive) as check:
        member = check.testzip()
        if member:
            parser.error(f"Archive endommagée dans {member}.")
    route = "/" + quote(archive.name)
    filename = quote(archive.name, safe="")

    class ArchiveHandler(BaseHTTPRequestHandler):
        def do_HEAD(self):
            self.send_archive(download=False)

        def do_GET(self):
            self.send_archive(download=True)

        def send_archive(self, download):
            if urlsplit(self.path).path not in ("/", route):
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            try:
                source = archive.open("rb")
            except FileNotFoundError:
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            with source:
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "application/zip")
                self.send_header("Content-Disposition", f"attachment; filename*=UTF-8''{filename}")
                self.send_header("Content-Length", str(source.seek(0, 2)))
                self.end_headers()
                if download:
                    source.seek(0)
                    copyfileobj(source, self.wfile)

    with ThreadingHTTPServer(("0.0.0.0", args.port), ArchiveHandler) as server:
        server.serve_forever()


if __name__ == "__main__":
    main()
