import {
  home,
  gallery,
  detail,
  verify,
  culture,
  about,
  missing,
} from "./pages/public/pages.js";
import {
  dashboard,
  management,
  editor,
  certAdmin,
  maintenance,
} from "./pages/admin/pages.js";

function route(hash = location.hash) {
  const [path, search = ""] = (hash.slice(1) || "/").split("?");
  const p = new URLSearchParams(search);
  const fixed = {
    "/": () => home(p),
    "/culture": culture,
    "/about": about,
    "/works": () => gallery(p),
    "/verify": () => verify(p),
    "/admin": dashboard,
    "/admin/works": () => management(p),
    "/admin/register": () => editor(""),
    "/admin/certificates": () => certAdmin(p),
    "/admin/data": maintenance,
  };
  if (fixed[path]) return { path, body: fixed[path]() };
  const admin = path.match(/^\/admin\/works\/([\w-]+)\/(edit|preview)$/);
  if (admin)
    return {
      path,
      body: admin[2] === "edit" ? editor(admin[1]) : detail(admin[1], true),
    };
  const pub = path.match(/^\/works\/([\w-]+)$/);
  return { path, body: pub ? detail(pub[1]) : missing() };
}

export { route };
