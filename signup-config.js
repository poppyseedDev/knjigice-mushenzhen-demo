// Shared signup API endpoint resolution.
// - When served from Vercel (*.vercel.app or *.knjigice.si), uses same-origin /api/signup.
// - When served from GitHub Pages (poppyseeddev.github.io), calls the deployed Vercel endpoint.
//   If Aurora adds a custom domain on Vercel (e.g. https://demo.knjigice.si for better China
//   reachability), update VERCEL_SIGNUP_ORIGIN below in one place.
(function () {
  var VERCEL_SIGNUP_ORIGIN = "https://knjigice-mushenzhen-demo.vercel.app";
  var host = window.location.hostname || "";
  var isSameOriginBackend =
    host.endsWith(".vercel.app") ||
    host === "knjigice.si" ||
    host.endsWith(".knjigice.si") ||
    host === "localhost" ||
    host === "127.0.0.1";
  window.KNJIGICE_SIGNUP_API = isSameOriginBackend
    ? "/api/signup"
    : VERCEL_SIGNUP_ORIGIN + "/api/signup";
})();
