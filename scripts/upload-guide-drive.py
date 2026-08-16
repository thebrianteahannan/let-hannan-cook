#!/usr/bin/env python3
"""Upload Let-Hannan-Cook-Guide.pdf to Google Drive CursorFiles. Never print secrets."""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

FOLDER_NAME = "CursorFiles"
PDF_NAME = "Let-Hannan-Cook-Guide.pdf"


def fail(msg: str) -> None:
    print(msg, file=sys.stderr)
    raise SystemExit(1)


def normalize_client_id(raw: str) -> str:
    suffix = ".apps.googleusercontent.com"
    value = raw.strip()
    while value.endswith(suffix):
        value = value[: -len(suffix)]
    return value + suffix


def secret() -> dict:
    raw = os.environ.get("Google Drive")
    if not raw:
        fail("Google Drive secret is missing")
    data = json.loads(raw)
    data["client_id"] = normalize_client_id(str(data.get("client_id") or ""))
    return data


def refresh(creds: dict) -> str:
    body = urllib.parse.urlencode(
        {
            "client_id": creds["client_id"],
            "client_secret": creds["client_secret"],
            "refresh_token": creds["refresh_token"],
            "grant_type": "refresh_token",
        }
    ).encode()
    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urllib.request.urlopen(req) as res:
        token = json.loads(res.read().decode())
    access = token.get("access_token")
    if not access:
        fail("Could not refresh Google Drive access")
    return access


def api(access: str, method: str, url: str, data: bytes | None = None, content_type: str | None = None) -> dict:
    headers = {"Authorization": f"Bearer {access}"}
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as res:
            raw = res.read().decode()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as err:
        fail(f"Drive request failed: {err.code}")


def list_all(access: str, q: str, fields: str) -> list[dict]:
    out: list[dict] = []
    page = ""
    while True:
        params = {
            "q": q,
            "spaces": "drive",
            "pageSize": "100",
            "fields": f"nextPageToken, files({fields})",
        }
        if page:
            params["pageToken"] = page
        url = "https://www.googleapis.com/drive/v3/files?" + urllib.parse.urlencode(params)
        data = api(access, "GET", url)
        out.extend(data.get("files") or [])
        page = data.get("nextPageToken") or ""
        if not page:
            return out


def cursorfiles_id(access: str) -> str:
    rows = list_all(
        access,
        "(name contains 'CursorFiles' or name contains 'cursorfiles') and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
        "id, name, createdTime",
    )
    matches = [r for r in rows if (r.get("name") or "").casefold() == "cursorfiles"]
    if matches:
        matches.sort(key=lambda r: r.get("createdTime") or "")
        return matches[0]["id"]
    created = api(
        access,
        "POST",
        "https://www.googleapis.com/drive/v3/files?fields=id",
        json.dumps({"name": FOLDER_NAME, "mimeType": "application/vnd.google-apps.folder"}).encode(),
        "application/json",
    )
    return created["id"]


def unique_name(access: str, folder_id: str, name: str) -> str:
    existing = {
        r["name"]
        for r in list_all(
            access,
            f"'{folder_id}' in parents and trashed = false and name contains 'Let-Hannan-Cook-Guide'",
            "id, name",
        )
    }
    if name not in existing:
        return name
    stem, ext = name.rsplit(".", 1)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    candidate = f"{stem}_{stamp}.{ext}"
    n = 2
    while candidate in existing:
        candidate = f"{stem}_{stamp}_{n}.{ext}"
        n += 1
    return candidate


def upload(access: str, folder_id: str, path: Path, name: str) -> dict:
    meta = json.dumps({"name": name, "parents": [folder_id]})
    boundary = f"lhc{int(time.time())}"
    blob = path.read_bytes()
    body = (
        f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta}\r\n"
        f"--{boundary}\r\nContent-Type: application/pdf\r\n\r\n"
    ).encode() + blob + f"\r\n--{boundary}--\r\n".encode()
    return api(
        access,
        "POST",
        "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink",
        body,
        f"multipart/related; boundary={boundary}",
    )


def main() -> None:
    pdf = Path(sys.argv[1] if len(sys.argv) > 1 else "Let-Hannan-Cook-Guide.pdf")
    if not pdf.is_file():
        fail(f"Missing {pdf}")
    access = refresh(secret())
    folder = cursorfiles_id(access)
    name = unique_name(access, folder, PDF_NAME)
    result = upload(access, folder, pdf, name)
    print(json.dumps({"filename": result.get("name") or name, "webViewLink": result.get("webViewLink") or ""}))


if __name__ == "__main__":
    main()
