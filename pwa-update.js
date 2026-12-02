/* Pemeriksaan pembaruan PWA. Tidak mengakses atau mengubah data aplikasi. */
(() => {
  if (!("serviceWorker" in navigator)) return;

  const detectAppVersion = async () => {
    try {
      const response = await fetch("./app-version.json", {cache: "no-store"});
      if (!response.ok) return;
      const info = await response.json();
      if (!info.version) return;
      const previous = localStorage.getItem("simssb_app_version");
      if (previous && previous !== info.version) {
        console.info(`SIM-SSB diperbarui: ${previous} → ${info.version}`);
      }
      localStorage.setItem("simssb_app_version", info.version);
    } catch (error) {
      // Pemeriksaan versi tidak boleh menghambat aplikasi utama.
    }
  };

  const checkForUpdate = async () => {
    try {
      await detectAppVersion();
      const registration = await navigator.serviceWorker.getRegistration("./");
      if (registration) await registration.update();
    } catch (error) {
      console.info("Pemeriksaan pembaruan SIM-SSB ditunda:", error);
    }
  };

  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./sw.js", {
        scope: "./",
        updateViaCache: "none"
      });
      await detectAppVersion();

      // Cek versi saat aplikasi dibuka dan saat pengguna kembali online/aktif.
      await registration.update();
      window.addEventListener("focus", checkForUpdate);
      window.addEventListener("online", checkForUpdate);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") checkForUpdate();
      });

      // Pemeriksaan berkala untuk aplikasi yang dibiarkan terbuka.
      window.setInterval(checkForUpdate, 60 * 60 * 1000);

      // Worker baru akan aktif otomatis setelah semua tab versi lama ditutup.
      // Tidak ada reload paksa agar input yang belum selesai tidak terputus.
    } catch (error) {
      console.warn("PWA Service Worker tidak dapat didaftarkan:", error);
    }
  });
})();
