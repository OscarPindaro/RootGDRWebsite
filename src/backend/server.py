from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, RedirectResponse

from .auth.routes.auth import router as auth_router
from .auth.routes.auth import dev_router as dev_auth_router
from .auth.views import dev_router as dev_auth_views_router
from .health.routes import router as health_router
from .health.service import build_info
from .auth.routes.invitations import router as invitation_router
from .characters.routes import router as characters_router
from .content.actions import router as content_actions_router
from .drawings.routes import router as drawings_router
from .libraries.routes import router as libraries_router
from .images.routes import router as images_router
from .agents.handlers import register_agent_error_handlers
from .agents.routes import router as agents_router
from .npcs.routes import router as npcs_router
from .palette import router as palette_router
from .pages.routes import router as pages_router
from .places.routes import router as places_router
from .reports.routes import router as reports_router
from .sessions.routes import router as sessions_router
from .stories.routes import router as stories_router
from .config import AppConfig, get_app_config
from .db.db import DatabaseManager
from .errors import register_error_handlers
from .log import RequestContextMiddleware, setup_logging
from .users.routes import router as users_router
from .worlds.routes import router as worlds_router
from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from starlette.types import Scope


COMPONENT_ASSET_SUFFIXES = frozenset({".css", ".js"})


class ComponentAssetFiles(StaticFiles):
    """Serve a component's declared CSS/JS, never its Jinja source.

    JinjaX links ``/static/components/<folder>/<Name>.css`` and ``.js``, which
    live beside the ``.jinja`` templates in the same directory. The extension
    allowlist is what keeps the sources unreadable; path resolution, content
    types, conditional requests and range requests stay StaticFiles' job.
    """

    async def get_response(self, path: str, scope: Scope) -> Response:
        if Path(path).suffix.lower() not in COMPONENT_ASSET_SUFFIXES:
            raise HTTPException(status_code=404)
        return await super().get_response(path, scope)


@asynccontextmanager
async def lifespan(app: FastAPI):
    config: AppConfig = app.state.config
    db_manager = DatabaseManager(config.database)
    app.state.db_manager = db_manager
    try:
        yield
    finally:
        await db_manager.close()


def create_app(config: AppConfig | None = None) -> FastAPI:
    if config is None:
        config = get_app_config()

    setup_logging(config.logging)
    app = FastAPI(
        title="Fantasy Backend",
        version=build_info().version,
        lifespan=lifespan,
    )
    app.state.config = config

    # A report's reproduction is a product feature, not the development
    # recorder: it is available wherever reporting is, and only a request that
    # carries its cookie touches the disk. It is registered before the
    # correlation middleware so the step it writes can name the request and the
    # trace it belongs to.
    from .filesystem.local import LocalFileSystem  # noqa: PLC0415
    from .reports.recording import ReportRecorderMiddleware  # noqa: PLC0415

    app.add_middleware(
        ReportRecorderMiddleware,
        filesystem=LocalFileSystem(config.storage.storage_root),
    )

    # Outermost middleware: bind correlation ids for the whole request and
    # echo the request id back in the response headers.
    app.add_middleware(RequestContextMiddleware)

    # Designed HTML error pages for browser navigation; JSON for API clients.
    register_error_handlers(app)
    register_agent_error_handlers(app)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_credentials=config.cors_allow_credentials,
        allow_methods=config.cors_allow_methods,
        allow_headers=config.cors_allow_headers,
    )

    if config.frontend:
        if config.frontend.enabled:
            # JinjaX generates asset URLs like /static/components/common/button.css.
            # Mount the components directory BEFORE the generic /static mount so
            # the more specific prefix takes priority. The mount holds the .jinja
            # sources too, so only the declared asset extensions are served.
            app.mount(
                "/static/components",
                ComponentAssetFiles(directory=config.frontend.components_dir),
                name="components-static",
            )
        # The shared asset root (fonts, images) is not the JinjaX view layer:
        # the SPA reads /static/fonts/* and /static/img/* with the view layer
        # off, so this mount stays outside the `enabled` switch.
        app.mount(
            "/static", StaticFiles(directory=config.frontend.static_dir), name="static"
        )

    # normal router import
    app.include_router(users_router)
    app.include_router(auth_router)
    app.include_router(health_router)
    if config.env == "dev":
        app.include_router(dev_auth_router)
    app.include_router(invitation_router)
    app.include_router(worlds_router)
    app.include_router(characters_router)
    app.include_router(drawings_router)
    app.include_router(libraries_router)
    app.include_router(images_router)
    app.include_router(agents_router)
    app.include_router(content_actions_router)
    app.include_router(npcs_router)
    app.include_router(palette_router)
    app.include_router(places_router)
    app.include_router(pages_router)
    app.include_router(reports_router)
    app.include_router(sessions_router)
    app.include_router(stories_router)

    # Content sections register their overview count query here, so the world
    # overview stays a view over the features instead of reaching into them.
    from .characters.service import count_characters  # noqa: PLC0415
    from .npcs.service import count_npcs  # noqa: PLC0415
    from .pages.service import count_pages  # noqa: PLC0415
    from .places.service import count_places  # noqa: PLC0415
    from .sessions.service import count_sessions  # noqa: PLC0415
    from .stories.service import count_stories  # noqa: PLC0415
    from .worlds.overview import register_counter  # noqa: PLC0415

    register_counter("personaggi", count_characters)
    register_counter("npc", count_npcs)
    register_counter("luoghi", count_places)
    register_counter("pagine", count_pages)
    register_counter("sessioni", count_sessions)
    register_counter("storie", count_stories)

    # Importing the registry registers every model with Base.metadata so
    # DatabaseManager.initialize_tables() / alembic see all tables, including
    # features that have no router mounted (e.g. files/).
    from .db import registry  # noqa: F401, PLC0415

    # optional frontend routes
    if config.frontend and config.frontend.enabled:
        from .auth.views import router as auth_views_router  # noqa: PLC0415
        from .characters.views import router as characters_views_router  # noqa: PLC0415
        from .drawings.views import router as drawings_views_router  # noqa: PLC0415
        from .npcs.views import router as npcs_views_router  # noqa: PLC0415
        from .pages.views import router as pages_views_router  # noqa: PLC0415
        from .places.views import router as places_views_router  # noqa: PLC0415
        from .sessions.views import router as sessions_views_router  # noqa: PLC0415
        from .stories.views import router as stories_views_router  # noqa: PLC0415
        from .users.views import router as users_views_router  # noqa: PLC0415
        from .views import router as views_router  # noqa: PLC0415
        from .worlds.views import router as worlds_views_router  # noqa: PLC0415

        app.include_router(auth_views_router)
        if config.env == "dev":
            app.include_router(dev_auth_views_router)
        app.include_router(characters_views_router)
        app.include_router(drawings_views_router)
        app.include_router(npcs_views_router)
        app.include_router(places_views_router)
        app.include_router(pages_views_router)
        app.include_router(sessions_views_router)
        app.include_router(stories_views_router)
        app.include_router(users_views_router)
        app.include_router(views_router)
        app.include_router(worlds_views_router)

        # Dev-only: the component showcase and the bulk import/export routes.
        if config.env == "dev":
            from .content.dev_routes import router as dev_content_router  # noqa: PLC0415
            from .showcase.views import router as showcase_router  # noqa: PLC0415

            app.include_router(showcase_router)
            app.include_router(dev_content_router)

        # The action recorder: always in dev, elsewhere when explicitly enabled.
        if config.env == "dev" or (config.replay and config.replay.enabled):
            from .replay.middleware import ReplayMiddleware  # noqa: PLC0415
            from .replay.routes import router as replay_router  # noqa: PLC0415

            app.include_router(replay_router)
            app.add_middleware(ReplayMiddleware)

    # health check endpoint
    @app.get("/ping")
    async def ping():
        return {"status": "ok"}

    # Client SPA bundle (react-frontend-plan): registered after every API and
    # view router so it only catches what nothing else owns. Independent of
    # the JinjaX layer: at cutover the views switch off and this takes over
    # every client route.
    if config.frontend and config.frontend.spa_dir:
        dist = Path(config.frontend.spa_dir)
        if dist.is_dir() and (dist / "index.html").is_file():
            assets = dist / "assets"
            if assets.is_dir():
                app.mount("/assets", StaticFiles(directory=assets), name="spa-assets")

            # These prefixes belong to the backend; note the pattern has no
            # leading slash: the path converter strips it.
            SPA_EXCLUDED = ("api/", "static/", "auth/", "health/", "replay/", "ping")

            @app.api_route(
                "/{full_path:path}",
                methods=["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
                include_in_schema=False,
            )
            async def spa_fallback(request: Request, full_path: str):
                if full_path.startswith(SPA_EXCLUDED):
                    # Mirror Starlette's redirect_slashes, which this catch-all
                    # would otherwise shut off: a slash-less call reaches the
                    # slash-terminated route (e.g. POST /api/worlds).
                    redirect_target = f"/{full_path}/"
                    method = request.method if request.method != "HEAD" else "GET"
                    for route in app.router.routes:
                        if getattr(
                            route, "path", ""
                        ) == redirect_target and method in getattr(
                            route, "methods", ()
                        ):
                            query = f"?{request.url.query}" if request.url.query else ""
                            # Relative location: the SPA origin (through any
                            # proxy) must stay the origin the cookie belongs
                            # to; an absolute URL would leak the backend's
                            # host through a dev proxy.
                            return Response(
                                status_code=307,
                                headers={"location": redirect_target + query},
                            )
                    raise HTTPException(status_code=404)
                candidate = dist / full_path
                if full_path and candidate.is_file():
                    return FileResponse(candidate)
                return FileResponse(dist / "index.html", media_type="text/html")

    return app


app = create_app()


if __name__ == "__main__":
    config = get_app_config()
    app = create_app(config)
