document.addEventListener("DOMContentLoaded", function () {
  /* ========== 1. Swiper (один экземпляр!) ========== */
  if (typeof Swiper !== "undefined") {
    new Swiper(".hero__slider", {
      loop: true,
      speed: 600,
      autoplay: {
        delay: 3500,
        disableOnInteraction: false,
      },
      pagination: {
        el: ".hero__dots",
        clickable: true,
      },
      effect: "fade",
      fadeEffect: { crossFade: true },
      grabCursor: true,
    });
  }

  /* ========== 3. Бесконечная лента клиентов ========== */
  if (
    typeof Swiper !== "undefined" &&
    document.querySelector(".clients__slider")
  ) {
    new Swiper(".clients__slider", {
      loop: true,
      speed: 4000, // скорость одного «прогона» (чем больше — тем плавнее)
      spaceBetween: 48,
      slidesPerView: "auto", // ширина слайда = auto (по контенту)
      grabCursor: true,
      allowTouchMove: false, // лента не свайпается — только автобег
      autoplay: {
        delay: 0, // без паузы между слайдами
        disableOnInteraction: false,
        pauseOnMouseEnter: true, // пауза при наведении
      },
      freeMode: {
        enabled: true,
        momentum: false,
        sticky: false,
      },
    });
  }

  /* ========== 2. 3D Tilt только при наведении на .hero__image ========== */
  const images = document.querySelectorAll(".hero__image");
  if (!images.length) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const MAX_TILT = 12; // градусы
  const LIFT = 6; // px подъёма

  images.forEach((img) => {
    let targetX = 0,
      targetY = 0;
    let currentX = 0,
      currentY = 0;
    let hovering = false;
    let raf = null;

    function animate() {
      currentX += (targetX - currentX) * 0.15;
      currentY += (targetY - currentY) * 0.15;

      const lift = hovering ? LIFT : 0;

      img.style.transform =
        `perspective(1200px) ` +
        `rotateX(${currentX.toFixed(2)}deg) ` +
        `rotateY(${currentY.toFixed(2)}deg) ` +
        `translateZ(${lift}px) ` +
        `scale(1.04)`;

      const done =
        !hovering &&
        Math.abs(targetX - currentX) < 0.05 &&
        Math.abs(targetY - currentY) < 0.05;

      if (done) {
        // Возврат завершён — снимаем inline-transform,
        // чтобы дальше работал только CSS
        img.style.transform = "";
        img.classList.remove("is-tilting");
        raf = null;
        return;
      }
      raf = requestAnimationFrame(animate);
    }

    function start() {
      if (!raf) raf = requestAnimationFrame(animate);
    }

    img.addEventListener("mouseenter", () => {
      hovering = true;
      img.classList.add("is-tilting");
      start();
    });

    img.addEventListener("mousemove", (e) => {
      const rect = img.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
      const py = (e.clientY - rect.top) / rect.height - 0.5;

      targetY = px * MAX_TILT * 2; // влево/вправо
      targetX = -py * MAX_TILT * 2; // вверх/вниз
      start();
    });

    img.addEventListener("mouseleave", () => {
      hovering = false;
      targetX = 0;
      targetY = 0;
      start();
    });
  });
});

/* ========== 4. Стопка-карусель «Результат нашей работы» ========== */
(function initWorksStack() {
  const sliderEl = document.querySelector(".works__slider");
  if (!sliderEl || typeof Swiper === "undefined") return;

  // Подписи для слайдов (порядок = порядок в HTML)
  const captions = [
    "Как мы превратили «старый сайт» в цифровой шедевр на 1С-Битрикс",
    "Интернет-магазин с интеграцией 1С и личным кабинетом",
    "Корпоративный портал для производственной компании",
    "Лендинг для запуска нового продукта на рынке B2B",
    "Редизайн сайта туристической компании с ростом конверсии",
  ];
  const captionEl = document.getElementById("worksCaption");

  const swiper = new Swiper(sliderEl, {
    effect: "cards",
    loop: true,
    centeredSlides: true,
    slidesPerView: 1,
    speed: 600,
    grabCursor: true,
    slideToClickedSlide: true,
    watchSlidesProgress: true,
    autoplay: {
      delay: 4000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true,
    },
    pagination: {
      el: ".works__pagination",
      clickable: true,
    },
    // Настройки «палубы»: каждый следующий слайд меньше и глубже
    cardsEffect: {
      perSlideOffset: 90, // горизонтальное смещение (px)
      perSlideRotate: 0, // без поворота — «плоская» стопка
      rotate: false, // отключаем вращение
      slideShadows: false,
    },
    on: {
      init(sw) {
        applyStack(sw);
        syncCaption(sw);
        syncDots(sw);
      },
      setTransition(sw, duration) {
        sw.slides.forEach((slide) => {
          slide.style.transitionDuration = `${duration}ms`;
          slide.querySelector(".work__media").style.transitionDuration =
            `${duration}ms`;
        });
      },
      progress(sw) {
        applyStack(sw);
      },
      slideChange(sw) {
        syncCaption(sw);
        syncDots(sw);
      },
    },
  });

  /**
   * Ручная раскладка по уровням:
   * offset 0  → центральный, scale 1,    z 5
   * offset ±1 → средний,    scale 0.8,  z 4
   * offset ±2 → маленький,  scale 0.62, z 3
   * offset ±3+ → скрыт (дальше не показываем)
   */
  function applyStack(sw) {
    sw.slides.forEach((slide) => {
      const offset = slide.swiperSlideOffset
        ? Math.round(
            (slide.swiperSlideOffset - sw.translate) /
              (slide.offsetWidth + sw.params.spaceBetween || 1),
          )
        : 0;

      // Считаем «смещение от центра» через progress (надёжнее)
      const p = slide.progress; // -2..2 и т.д.
      const abs = Math.abs(p);

      let scale, z, opacity, x, y;

      if (abs < 0.5) {
        // центральный
        scale = 1;
        z = 5;
        opacity = 1;
        x = 0;
        y = 0;
      } else if (abs < 1.5) {
        // соседний
        const dir = Math.sign(p);
        scale = 0.8;
        z = 4;
        opacity = 1;
        x = dir * 220;
        y = 16;
      } else if (abs < 2.5) {
        // крайний
        const dir = Math.sign(p);
        scale = 0.62;
        z = 3;
        opacity = 1;
        x = dir * 400;
        y = 32;
      } else {
        // глубже — скрываем
        scale = 0.5;
        z = 1;
        opacity = 0;
        x = Math.sign(p) * 520;
        y = 40;
      }

      slide.style.transform = `translate3d(${x.toFixed(1)}px, ${y}px, 0) scale(${scale})`;
      slide.style.zIndex = z;
      slide.style.opacity = opacity;

      // лёгкое приглушение боковых
      const media = slide.querySelector(".work__media");
      if (media) {
        media.style.filter = abs < 0.5 ? "brightness(1)" : "brightness(.92)";
      }
    });
  }

  function syncCaption(sw) {
    if (!captionEl) return;
    const idx = sw.realIndex % captions.length;
    captionEl.style.opacity = 0;
    setTimeout(() => {
      captionEl.textContent = captions[idx];
      captionEl.style.opacity = 1;
    }, 150);
  }

  function syncDots(sw) {
    const active = sw.realIndex;
    document.querySelectorAll(".work__dot").forEach((dot, i) => {
      dot.classList.toggle("work__dot--active", i === active % 5);
    });
  }
})();

const positions = ["active", "right", "far-right", "far-left", "left"];
const positionClasses = positions.map(
  (position) => `slider__slide--${position}`,
);

for (const slider of document.querySelectorAll(".slider")) {
  const carousel = slider.querySelector(".slider__carousel");
  const track = slider.querySelector(".slider__track");
  const slides = [...track.querySelectorAll(".slider__slide")];
  const dots = [...slider.querySelectorAll(".slider__dot")];
  const controls = slider.querySelector(".slider__controls");
  const caption = slider.querySelector(".slider__caption");
  const status = slider.querySelector('[role="status"]');
  const showAll = slider.querySelector(".slider__all");
  let current = Math.max(
    0,
    slides.findIndex((slide) => slide.classList.contains(positionClasses[0])),
  );
  let expanded = false;
  let gesture;

  function render(index, announce = false) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const offset = (i - current + slides.length) % slides.length;
      slide.classList.remove(...positionClasses);
      if (positionClasses[offset]) slide.classList.add(positionClasses[offset]);
      if (expanded || i === current) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    dots.forEach((dot, i) => {
      if (i === current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    caption.textContent =
      slides[current].querySelector("figcaption").textContent;
    if (announce)
      status.textContent = `Слайд ${current + 1} из ${slides.length}. ${caption.textContent}`;
  }

  for (const img of track.querySelectorAll("img")) {
    function showFallback() {
      if (img.hidden) return;
      const fallback = document.createElement("span");
      fallback.textContent = "Изображение недоступно";
      img.hidden = true;
      img.after(fallback);
    }
    img.addEventListener("error", showFallback, { once: true });
    if (img.complete && !img.naturalWidth) showFallback();
  }

  slider
    .querySelector(".slider__arrow--prev")
    .addEventListener("click", () => render(current - 1, true));
  slider
    .querySelector(".slider__arrow--next")
    .addEventListener("click", () => render(current + 1, true));
  dots.forEach((dot, i) =>
    dot.addEventListener("click", () => render(i, true)),
  );

  carousel.addEventListener("keydown", (event) => {
    if (
      expanded ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const step =
      event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    render(current + step, true);
  });

  track.addEventListener("pointerdown", (event) => {
    if (expanded || event.pointerType === "mouse" || !event.isPrimary) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    track.setPointerCapture(event.pointerId);
  });

  track.addEventListener("pointerup", (event) => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = undefined;
    if (!expanded && Math.abs(dx) >= 45 && Math.abs(dx) > 1.25 * Math.abs(dy)) {
      render(current + (dx < 0 ? 1 : -1), true);
    }
  });

  track.addEventListener("lostpointercapture", () => {
    gesture = undefined;
  });

  showAll.addEventListener("click", () => {
    expanded = !expanded;
    slider.classList.toggle("slider--all", expanded);
    showAll.setAttribute("aria-expanded", String(expanded));
    showAll.textContent = expanded ? "Свернуть" : "Смотреть все";
    controls.hidden = caption.hidden = expanded;
    if (expanded) carousel.removeAttribute("aria-roledescription");
    else carousel.setAttribute("aria-roledescription", "карусель");
    render(current);
  });

  render(current);
  controls.hidden = showAll.hidden = false;
}

document.addEventListener("DOMContentLoaded", () => {
  const team = document.querySelector(".team");
  if (!team) return;

  const employees = [
    { name: "Артемий Щепелев", role: "Fronted разработчик", initials: "АЩ" },
    {
      name: "Евгений Прудников",
      role: "CEO, Директор",
      initials: "ЕП",
      portrait: "assets/images/team/prudnikov.png",
    },
    { name: "Елена Прудникова", role: "Бухгалтер", initials: "ЕП" },
    {
      name: "Дмитрий Барзылович",
      role: "Системный администратор",
      initials: "ДБ",
    },
  ];

  const members = team.querySelector(".team-members");
  const template = document.querySelector("#team-member-template");
  const count = team.querySelector(".team-count");
  const status = team.querySelector(".team-status");
  const canHover = window.matchMedia("(any-hover: hover)");
  const featured = 1;
  const length = employees.length;
  let active = featured;
  let touch = null;
  let suppressClickUntil = 0;

  const cards = employees.map((employee, index) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const select = card.querySelector(".member-select");
    card.querySelector(".member-name").textContent = employee.name;
    card.querySelector(".member-role").textContent = employee.role;
    card.querySelector(".member-initials").textContent = employee.initials;

    if (employee.portrait) {
      const image = new Image();
      image.alt = "";
      image.addEventListener("error", () => image.remove(), { once: true });
      image.src = employee.portrait;
      card.querySelector(".member-portrait").append(image);
    }

    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && canHover.matches) activate(index);
    });
    select.addEventListener("click", () => activate(index));
    members.append(card);
    return { card, select };
  });

  function activate(index) {
    active = (index + length) % length;
    for (const [position, { card, select }] of cards.entries()) {
      const selected = position === active;
      card.classList.toggle("is-active", selected);
      select.setAttribute("aria-pressed", String(selected));
    }
    const page = ((active - featured + length) % length) + 1;
    count.textContent = `${page}/${length}`;
    count.setAttribute(
      "aria-label",
      `Сотрудник ${page} из ${length}. Показать следующего`,
    );
    status.textContent = `${employees[active].name}, ${employees[active].role}. ${page} из ${length}.`;
  }

  team
    .querySelector(".team-prev")
    .addEventListener("click", () => activate(active - 1));
  team
    .querySelector(".team-next")
    .addEventListener("click", () => activate(active + 1));
  count.addEventListener("click", () => activate(active + 1));

  document.addEventListener("keydown", (event) => {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if (
      document.activeElement !== document.body &&
      !team.contains(document.activeElement)
    )
      return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    activate(active + (event.key === "ArrowRight" ? 1 : -1));
  });

  members.addEventListener(
    "touchstart",
    (event) => {
      touch = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true },
  );

  members.addEventListener(
    "touchend",
    (event) => {
      const start = touch;
      touch = null;
      if (!start) return;
      const end = Array.from(event.changedTouches).find(
        (point) => point.identifier === start.identifier,
      );
      if (!end) return;
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      suppressClickUntil = performance.now() + 400;
      activate(active + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );

  members.addEventListener(
    "touchcancel",
    () => {
      touch = null;
    },
    { passive: true },
  );
  members.addEventListener(
    "click",
    (event) => {
      if (
        !suppressClickUntil ||
        event.detail === 0 ||
        performance.now() >= suppressClickUntil
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true },
  );

  activate(featured);
});

document.addEventListener("DOMContentLoaded", () => {
  const teamSwiperEl = document.querySelector(".team-swiper");
  if (!teamSwiperEl) return;

  const total = teamSwiperEl.querySelectorAll(".team-slide").length;
  const countEl = document.querySelector(".team-count");
  const prevBtn = document.querySelector(".team-prev");
  const nextBtn = document.querySelector(".team-next");

  const teamSwiper = new Swiper(teamSwiperEl, {
    slidesPerView: 4,
    spaceBetween: 30,
    loop: true,
    speed: 500,
    grabCursor: true,
    watchSlidesProgress: true,
    keyboard: {
      enabled: true,
      onlyInViewport: true,
    },
    breakpoints: {
      0: { slidesPerView: 1, spaceBetween: 16 },
      600: { slidesPerView: 2, spaceBetween: 20 },
      900: { slidesPerView: 3, spaceBetween: 20 },
      1200: { slidesPerView: 4, spaceBetween: 30 },
    },
    on: {
      init(swiper) {
        updateCount(swiper);
      },
      slideChange(swiper) {
        updateCount(swiper);
      },
    },
  });

  function updateCount(swiper) {
    const current = swiper.realIndex + 1;
    countEl.textContent = `${current}/${total}`;
    countEl.setAttribute(
      "aria-label",
      `Сотрудник ${current} из ${total}. Показать следующего`,
    );
  }

  prevBtn.addEventListener("click", () => teamSwiper.slidePrev());
  nextBtn.addEventListener("click", () => teamSwiper.slideNext());
  countEl.addEventListener("click", () => teamSwiper.slideNext());
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".contact__form");
  if (!form) return;

  const status = form.querySelector(".contact__status");
  const submit = form.querySelector(".contact__submit");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    status.textContent = "";
    status.classList.remove("is-success", "is-error");

    if (!form.checkValidity()) {
      form.reportValidity();
      status.textContent = "Пожалуйста, заполните обязательные поля.";
      status.classList.add("is-error");
      return;
    }

    submit.disabled = true;
    submit.textContent = "Отправляем...";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      status.textContent =
        "Спасибо! Заявка отправлена. Мы свяжемся с вами в течение 24 часов.";
      status.classList.add("is-success");
      form.reset();
    } catch (error) {
      status.textContent =
        "Не удалось отправить заявку. Попробуйте ещё раз или напишите на info@megaorion.ru.";
      status.classList.add("is-error");
    } finally {
      submit.disabled = false;
      submit.textContent = "Получить консультацию";
    }
  });
});

/* ===== Маска и валидация телефона в российском формате ===== */

(function () {
  const phoneInput = document.getElementById("contact-phone");
  if (!phoneInput) return;

  const errorEl = document.querySelector('[data-error-for="contact-phone"]');

  // Оставляем только цифры
  function digitsOnly(value) {
    return value.replace(/\D/g, "");
  }

  // Приводим к +7 (XXX) XXX-XX-XX
  function formatPhone(value) {
    let digits = digitsOnly(value);

    // Если пользователь начал с 8 — заменяем на 7
    if (digits.startsWith("8")) digits = "7" + digits.slice(1);

    // Если не начинается с 7 — добавляем 7
    if (!digits.startsWith("7")) digits = "7" + digits;

    // Ограничиваем 11 цифрами (7 + 10)
    digits = digits.slice(0, 11);

    const d = digits.slice(1); // без 7
    const p1 = d.slice(0, 3);
    const p2 = d.slice(3, 6);
    const p3 = d.slice(6, 8);
    const p4 = d.slice(8, 10);

    let out = "+7";
    if (p1) out += ` (${p1}`;
    if (p1.length === 3) out += ")";
    if (p2) out += ` ${p2}`;
    if (p3) out += `-${p3}`;
    if (p4) out += `-${p4}`;
    return out;
  }

  function validatePhone(value) {
    const digits = digitsOnly(value);
    return digits.length === 11 && digits.startsWith("7");
  }

  function setError(message) {
    if (errorEl) errorEl.textContent = message || "";
    phoneInput.classList.toggle("is-invalid", Boolean(message));
  }

  phoneInput.addEventListener("input", () => {
    phoneInput.value = formatPhone(phoneInput.value);
    if (validatePhone(phoneInput.value)) setError("");
  });

  phoneInput.addEventListener("blur", () => {
    if (!phoneInput.value) return;
    if (!validatePhone(phoneInput.value)) {
      setError("Введите телефон в формате +7 (999) 999-99-99");
    } else {
      setError("");
    }
  });

  phoneInput.addEventListener("focus", () => {
    if (!phoneInput.value) phoneInput.value = "+7 ";
  });

  // Валидация при отправке
  const form = phoneInput.closest("form");
  if (form) {
    form.addEventListener(
      "submit",
      (event) => {
        if (!validatePhone(phoneInput.value)) {
          event.preventDefault();
          setError("Введите телефон в формате +7 (999) 999-99-99");
          phoneInput.focus();
        }
      },
      true,
    );
  }
})();

/* ===== Имя выбранного файла ===== */

(function () {
  const fileInput = document.querySelector(".contact__file-input");
  if (!fileInput) return;

  const fileLabel = fileInput.closest(".contact__file");
  const fileNameEl = document.querySelector(".contact__file-name");

  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) {
      fileNameEl.textContent = "";
      fileLabel.classList.remove("has-file");
      return;
    }

    fileNameEl.textContent = file.name;
    fileLabel.classList.add("has-file");
  });
})();

document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".interesting");
  if (!section) return;

  const tabs = [...section.querySelectorAll(".interesting__tab")];
  const list = section.querySelector(".interesting__list");
  const feature = section.querySelector(".interesting__feature");
  const image = section.querySelector(".interesting__image");
  const dateEl = section.querySelector(".interesting__date");
  const nameEl = section.querySelector(".interesting__name");
  const linkEl = section.querySelector(".interesting__link");

  const data = {
    news: [
      {
        date: "26.10.2026",
        title:
          "PHP2Shell: критическая уязвимость в PHP и почему Beget снова доказал свой профессионализм",
        image: "assets/images/interesting/news_image.png",
      },
      {
        date: "12.10.2026",
        title: "«Мегаорион» получил государственную аккредитацию IT-компании",
        image: "assets/images/interesting/news_image.png",
      },
      {
        date: "06.10.2026",
        title:
          "Бизнес-встречи в усадьбе Гребнево: зачем предпринимателю живой диалог в 2026 году",
        image: "assets/images/interesting/news_image.png",
      },
    ],
    events: [
      {
        date: "20.11.2026",
        title: "Вебинар: как выбрать архитектуру B2B-портала на 1С-Битрикс",
        image: "assets/images/interesting/news_image.png",
      },
      {
        date: "05.11.2026",
        title: "Открытый день карьеры для backend-разработчиков",
        image: "assets/images/interesting/news_image.png",
      },
      {
        date: "15.10.2026",
        title: "Конференция «IT в промышленности»: итоги и запись",
        image: "assets/images/interesting/news_image.png",
      },
    ],
  };

  let currentTab = "news";
  let activeIndex = 0;

  function renderList() {
    const items = data[currentTab];
    list.innerHTML = items
      .map(
        (item, index) => `
      <li class="interesting__item ${index === activeIndex ? "is-active" : ""}" data-index="${index}">
        <div>
          <p class="interesting__item-date">${item.date}</p>
          <p class="interesting__item-title">${item.title}
          <a href="#" class="interesting__item-arrow" aria-hidden="true"></a>
          </p>
        </div>
      
      </li>
    `,
      )
      .join("");

    list.querySelectorAll(".interesting__item").forEach((el) => {
      el.addEventListener("click", () => {
        activeIndex = Number(el.dataset.index);
        renderList();
        renderFeature();
      });
    });
  }

  function renderFeature() {
    const item = data[currentTab][activeIndex];
    image.src = item.image;
    image.alt = item.title;
    dateEl.textContent = item.date;
    nameEl.textContent = item.title;
    linkEl.setAttribute("aria-label", `Читать: ${item.title}`);
  }

  function setTab(tab) {
    currentTab = tab;
    activeIndex = 0;
    tabs.forEach((btn) => {
      const isActive = btn.dataset.tab === tab;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    renderList();
    renderFeature();
  }

  tabs.forEach((btn) => {
    btn.addEventListener("click", () => setTab(btn.dataset.tab));
  });

  setTab(currentTab);
});

document.addEventListener("DOMContentLoaded", () => {
  const section = document.querySelector(".stages");
  if (!section) return;

  const tabs = [...section.querySelectorAll(".stages__tab")];
  const numberEl = section.querySelector(".stages__number");
  const nameEl = section.querySelector(".stages__name");
  const textEl = section.querySelector(".stages__text");
  const imageEl = section.querySelector(".stages__image");

  const stages = [
    {
      number: "01",
      name: "Аналитика и проектирование",
      text: "Изучаем бизнес-процессы компании, определяем требования к функционалу и интеграциям. Разрабатываем прототип и структуру будущего проекта, формируем техническое задание, которое становится основой для дальнейшей разработки.",
      image: "assets/images/steps/anal.png",
    },
    {
      number: "02",
      name: "Дизайн и прототипирование",
      text: "Создаём интерактивный прототип и визуальную концепцию. Согласовываем структуру, сценарии и оформление до начала разработки.",
      image: "assets/images/steps/anal.png",
    },
    {
      number: "03",
      name: "Разработка",
      text: "Верстаем и программируем проект, интегрируем с 1С и внешними сервисами. Ведём разработку спринтами с демонстрацией результатов.",
      image: "assets/images/steps/anal.png",
    },
    {
      number: "04",
      name: "Тестирование и запуск",
      text: "Проводим функциональное и нагрузочное тестирование, исправляем замечания, переносим проект на продакшн и настраиваем мониторинг.",
      image: "assets/images/steps/anal.png",
    },
    {
      number: "05",
      name: "Поддержка и развитие",
      text: "Сопровождаем проект после запуска: обновления, доработки, консультации и развитие функциональности под новые задачи бизнеса.",
      image: "assets/images/steps/anal.png",
    },
  ];

  let active = 0;

  function render(index) {
    active = (index + stages.length) % stages.length;
    const stage = stages[active];

    numberEl.textContent = stage.number;
    nameEl.textContent = stage.name;
    textEl.textContent = stage.text;
    imageEl.src = stage.image;
    imageEl.alt = stage.name;

    tabs.forEach((tab, i) => {
      const isActive = i === active;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => render(Number(tab.dataset.stage)));
  });

  section
    .querySelector(".stages__arrow--prev")
    .addEventListener("click", () => render(active - 1));
  section
    .querySelector(".stages__arrow--next")
    .addEventListener("click", () => render(active + 1));

  render(active);
});
