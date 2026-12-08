(() => {
  const doc = document;
  const email = "1362099386@qq.com";

  /* Copy email */
  const copyBtn = doc.querySelector("[data-copy-email]");
  if (copyBtn) {
    let timer = 0;
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        const input = doc.createElement("textarea");
        input.value = email;
        input.style.cssText = "position:fixed;left:-9999px;top:0";
        doc.body.appendChild(input);
        input.select();
        try { doc.execCommand("copy"); } catch {}
        input.remove();
      }
      copyBtn.textContent = "已复制";
      copyBtn.classList.add("is-copied");
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        copyBtn.textContent = "复制";
        copyBtn.classList.remove("is-copied");
      }, 1700);
    });
  }

  /* Gentle reveal on scroll */
  const revealItems = [...doc.querySelectorAll("[data-reveal]")];
  if ("IntersectionObserver" in window && revealItems.length) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  /* Small header state */
  const masthead = doc.querySelector(".masthead");
  const onScroll = () => {
    if (!masthead) return;
    masthead.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
