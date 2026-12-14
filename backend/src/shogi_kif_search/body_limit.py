# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""リクエストの本文の大きさに上限を設ける。"""

from http import HTTPStatus
from typing import TYPE_CHECKING

from fastapi import HTTPException
from starlette.responses import JSONResponse

if TYPE_CHECKING:
    from starlette.types import ASGIApp, Message, Receive, Scope, Send

TOO_LARGE_DETAIL = "本文が大きすぎます"


class BodySizeLimitMiddleware:
    """本文が上限を超えるリクエストを 413 で断る。

    `Content-Length` が上限を超えていれば、本文を読む前に断る。
    `Content-Length` がない chunked の場合に備えて、読みながらも数え、
    上限を超えたところで読むのをやめる。どちらの場合も、本文を最後まで読まないので、
    巨大な本文でメモリを使い切ることはない。
    """

    def __init__(self, app: ASGIApp, max_bytes: int) -> None:
        """ミドルウェアを作る。

        Args:
            app: 次に呼ぶ ASGI アプリ。
            max_bytes: 本文の大きさの上限。単位はバイト。
        """
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        """リクエストを1つ処理する。

        Args:
            scope: リクエストの情報。
            receive: 本文を受け取る関数。
            send: 応答を送る関数。
        """
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        content_length = _content_length(scope)
        if content_length is not None and content_length > self.max_bytes:
            response = JSONResponse(
                {"detail": TOO_LARGE_DETAIL}, status_code=HTTPStatus.REQUEST_ENTITY_TOO_LARGE
            )
            await response(scope, receive, send)
            return

        received = 0

        async def limited_receive() -> Message:
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > self.max_bytes:
                    # 本文を読んでいるのはエンドポイントより前の FastAPI なので、HTTPException で 413 にできる
                    raise HTTPException(
                        status_code=HTTPStatus.REQUEST_ENTITY_TOO_LARGE, detail=TOO_LARGE_DETAIL
                    )
            return message

        await self.app(scope, limited_receive, send)


def _content_length(scope: Scope) -> int | None:
    """`Content-Length` ヘッダーの値を返す。ないときや数でないときは None を返す。"""
    for name, value in scope["headers"]:
        if name == b"content-length":
            try:
                return int(value)
            except ValueError:
                return None
    return None
