/**
 * 鮨と和食 人結（B案）インタラクションスクリプト
 * 鮨と和食 人結 (B안) 인터랙션 스크립트
 */
// リロード時は常にページ最上部から開始（iOS Safariの遅延復元・残留ハッシュも確実にリセット）
// 새로고침 시 항상 최상단에서 시작 (iOS Safari의 지연 스크롤 복원·잔류 해시까지 확실히 초기화)
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

const navEntry = performance.getEntriesByType?.('navigation')?.[0];
const isPageReload = navEntry?.type === 'reload';
if (isPageReload && window.location.hash) {
  try {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch (_) {}
}

const forceScrollTopIfNeeded = () => {
  if (isPageReload || !window.location.hash) {
    window.scrollTo(0, 0);
  }
};

document.addEventListener('DOMContentLoaded', () => {
  forceScrollTopIfNeeded();
  window.addEventListener('load', () => {
    forceScrollTopIfNeeded();
    requestAnimationFrame(forceScrollTopIfNeeded);
  });
  const isEnglish = document.documentElement.lang === 'en';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // モーダル・ドロワー開閉時の背景スクロール制御 / 모달·드로어 열림 시 배경 스크롤 잠금 제어
  const syncBodyScrollLock = () => {
    const drawerOpen = document.getElementById('mobileDrawer')?.classList.contains('is-open');
    const modalOpen = document.getElementById('reserveModal')?.classList.contains('is-open');
    document.body.style.overflow = (drawerOpen || modalOpen) ? 'hidden' : '';
  };

  /* ==========================================================================
     1. スティッキーナビ・進捗バー・現在地ハイライト制御
        스크롤 고정 상단 바 · 진행도 바 · 현재 섹션 하이라이트 제어
     ========================================================================== */
  const stickyNav = document.getElementById('stickyNav');
  const floatingReserveCard = document.getElementById('floatingReserveCard');
  const reserveSection = document.getElementById('reserve');
  const scrollProgressBar = document.getElementById('navScrollProgress');
  const navSectionLinks = Array.from(document.querySelectorAll('.sticky-links a[href^="#"]:not([data-open-reserve])'));
  const trackedSections = navSectionLinks
    .map((link) => {
      const targetId = link.getAttribute('href')?.slice(1);
      const section = targetId ? document.getElementById(targetId) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  const updateScrollEffects = () => {
    const scrollY = window.scrollY;
    const vh = window.innerHeight;

    // スクロール量に応じたヘッダー表示切り替え / 스크롤 위치에 따른 상단 네비게이션 노출
    const passedHero = scrollY > vh * 0.55;
    if (stickyNav) {
      stickyNav.classList.toggle('is-shown', passedHero);
      stickyNav.classList.toggle('is-scrolled', scrollY > 16);
    }

    // ヒーロー通過後にフローティング予約カードを表示（予約セクション到達時は重複を避けて非表示）
    // 히어로 섹션 통과 후 플로팅 예약 카드 노출 (예약 섹션 도달 시 겹침 방지를 위해 숨김)
    if (floatingReserveCard) {
      const reachedReserve = reserveSection ? reserveSection.getBoundingClientRect().top < vh * 0.85 : false;
      const showFloating = passedHero && !reachedReserve;
      floatingReserveCard.classList.toggle('is-shown', showFloating);
      floatingReserveCard.setAttribute('aria-hidden', showFloating ? 'false' : 'true');
      floatingReserveCard.tabIndex = showFloating ? 0 : -1;
    }

    // ページ閲覧進捗バーの更新 / 페이지 스크롤 진행도 바 갱신
    if (scrollProgressBar) {
      const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 1);
      const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);
      scrollProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    // 現在表示中セクションのナビリンクをアクティブ化 / 현재 보고 있는 섹션의 네비게이션 링크 활성화
    if (trackedSections.length > 0) {
      const markerY = scrollY + vh * 0.35;
      let activeItem = null;
      trackedSections.forEach((item) => {
        if (item.section.offsetTop <= markerY) {
          activeItem = item;
        }
      });
      trackedSections.forEach((item) => {
        item.link.classList.toggle('is-active', item === activeItem);
      });
    }
  };

  // requestAnimationFrame によるスクロール間引き / requestAnimationFrame 기반 스크롤 쓰로틀링
  let scrollTicking = false;
  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      updateScrollEffects();
      scrollTicking = false;
    });
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  updateScrollEffects();

  /* ==========================================================================
     2. モバイルメニュードロワー制御 / 모바일 메뉴 드로어 제어
     ========================================================================== */
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerClose = document.getElementById('drawerClose');

  const openDrawer = () => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.add('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    mobileMenuBtn?.setAttribute('aria-expanded', 'true');
    syncBodyScrollLock();
  };

  const closeDrawer = () => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove('is-open');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    syncBodyScrollLock();
  };

  mobileMenuBtn?.addEventListener('click', openDrawer);
  drawerClose?.addEventListener('click', closeDrawer);
  document.querySelectorAll('.drawer-link, .drawer-lang').forEach((link) => {
    link.addEventListener('click', closeDrawer);
  });

  /* ==========================================================================
     2-2. アンカーリンクのスムーズスクロール＆遅延画像読み込み後の位置補正
          앵커 링크 부드러운 스크롤 및 지연 로딩(lazy) 높이 변동 오차 자동 보정
     ========================================================================== */
  const getAnchorScrollTop = (targetSection) => {
    const headerEl =
      targetSection.querySelector('.section-header-left, .section-header-center, .omoi-sticky-head') ||
      targetSection;
    const navHeight = stickyNav ? Math.max(0, stickyNav.getBoundingClientRect().bottom) : 0;
    const offsetMargin = 24;
    return Math.max(0, window.scrollY + headerEl.getBoundingClientRect().top - navHeight - offsetMargin);
  };

  let anchorAdjustTimer = null;
  document.querySelectorAll('a[href^="#"]:not([data-open-reserve])').forEach((link) => {
    link.addEventListener('click', (e) => {
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;

      const targetSection = hash === '#top' ? null : document.getElementById(hash.slice(1));
      if (hash !== '#top' && !targetSection) return;

      e.preventDefault();
      closeDrawer();
      clearTimeout(anchorAdjustTimer);

      const behavior = prefersReducedMotion.matches ? 'auto' : 'smooth';
      if (hash === '#top') {
        window.scrollTo({ top: 0, behavior });
        return;
      }

      const initialTop = getAnchorScrollTop(targetSection);
      window.scrollTo({ top: initialTop, behavior });

      // loading="lazy" 画像展開による高さズレを600ms後にチェックし25px超なら再補正
      // loading="lazy" 이미지 로드로 인한 높이 변화를 600ms 후 확인해 25px 초과 시 자동 재보정
      anchorAdjustTimer = setTimeout(() => {
        const correctedTop = getAnchorScrollTop(targetSection);
        if (Math.abs(correctedTop - window.scrollY) > 25) {
          window.scrollTo({ top: correctedTop, behavior });
        }
      }, 600);
    });
  });

  /* ==========================================================================
     3. スクロールリビールアニメーション / 스크롤 리빌 애니메이션
     ========================================================================== */
  const revealTargets = document.querySelectorAll('.reveal');
  if (revealTargets.length > 0) {
    if ('IntersectionObserver' in window && !prefersReducedMotion.matches) {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05 });

      revealTargets.forEach((el) => revealObserver.observe(el));
    } else {
      revealTargets.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ==========================================================================
     4. Flatpickr 日付ピッカー初期化（月曜定休） / Flatpickr 달력 초기화 (월요일 휴무)
     ========================================================================== */
  const dateInput = document.getElementById('customDatePicker');
  let datePickerInstance = null;

  if (dateInput && typeof flatpickr !== 'undefined') {
    const parentGroup = dateInput.closest('.form-group');
    datePickerInstance = flatpickr(dateInput, {
      locale: isEnglish ? 'default' : 'ja',
      minDate: 'today',
      dateFormat: 'Y-m-d',
      appendTo: parentGroup || undefined,
      static: true,
      disable: [
        (date) => date.getDay() === 1
      ],
      onOpen: (_selectedDates, _dateStr, instance) => {
        // カレンダー全体がモーダル内に収まるよう自動スクロール / 달력 전체가 모달 안에 보이도록 자동 스크롤
        requestAnimationFrame(() => {
          instance.calendarContainer?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      },
      onChange: () => {
        dateInput.classList.remove('is-invalid');
      }
    });
  }

  /* ==========================================================================
     5. 標準 <select> をダークカスタムドロップダウンに変換
        표준 <select>를 다크 커스텀 드롭다운 패널로 변환
     ========================================================================== */
  const customSelectControllers = [];

  document.querySelectorAll('select.form-select').forEach((select) => {
    if (select.dataset.customized) return;
    select.dataset.customized = 'true';
    select.classList.add('sr-only-select');
    select.tabIndex = -1;

    const wrapper = document.createElement('div');
    wrapper.className = 'custom-select-wrapper';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    const labelSpan = document.createElement('span');
    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'custom-select-arrow';
    arrowSpan.textContent = '▼';
    arrowSpan.setAttribute('aria-hidden', 'true');

    trigger.append(labelSpan, arrowSpan);
    wrapper.appendChild(trigger);

    const optionsList = document.createElement('ul');
    optionsList.className = 'custom-select-options';
    optionsList.setAttribute('role', 'listbox');

    const closeDropdown = () => {
      wrapper.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
    };

    const syncLabel = () => {
      const selectedOpt = select.options[select.selectedIndex];
      const isPlaceholder = !selectedOpt || selectedOpt.disabled;
      labelSpan.textContent = selectedOpt ? selectedOpt.textContent : '';
      labelSpan.classList.toggle('placeholder', isPlaceholder);
    };

    const optionItems = [];
    Array.from(select.options).forEach((opt, idx) => {
      if (opt.disabled) return;
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.dataset.value = opt.value;
      li.textContent = opt.textContent;

      li.addEventListener('click', () => {
        optionItems.forEach((item) => item.classList.remove('is-selected'));
        li.classList.add('is-selected');
        select.selectedIndex = idx;
        select.dispatchEvent(new Event('change'));
        trigger.classList.remove('is-invalid');
        syncLabel();
        closeDropdown();
      });

      optionItems.push(li);
      optionsList.appendChild(li);
    });

    wrapper.appendChild(optionsList);
    syncLabel();

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !wrapper.classList.contains('is-open');
      customSelectControllers.forEach((ctrl) => ctrl.close());
      if (willOpen) {
        wrapper.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });

    const resetSelect = () => {
      select.selectedIndex = 0;
      optionItems.forEach((item) => item.classList.remove('is-selected'));
      trigger.classList.remove('is-invalid');
      syncLabel();
      closeDropdown();
    };

    customSelectControllers.push({
      wrapper,
      select,
      trigger,
      close: closeDropdown,
      reset: resetSelect
    });
  });

  document.addEventListener('click', (e) => {
    customSelectControllers.forEach(({ wrapper, close }) => {
      if (!wrapper.contains(e.target)) close();
    });
  });

  /* ==========================================================================
     6. 予約ポップアップモーダル開閉制御 / 예약 팝업 모달 열기·닫기 제어
     ========================================================================== */
  const reserveModal = document.getElementById('reserveModal');
  const modalBody = reserveModal?.querySelector('.modal-body');
  const closeModalBtn = document.getElementById('closeReserveModal');
  const courseSelect = document.getElementById('reserveCourse');
  const courseCtrl = customSelectControllers.find((ctrl) => ctrl.select === courseSelect);
  let lastFocusedTrigger = null;

  const openReserveModal = () => {
    if (!reserveModal) return;
    lastFocusedTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeDrawer();
    if (modalBody) modalBody.scrollTop = 0;
    reserveModal.classList.add('is-open');
    reserveModal.setAttribute('aria-hidden', 'false');
    syncBodyScrollLock();
    closeModalBtn?.focus({ preventScroll: true });
  };

  const closeReserveModal = () => {
    if (!reserveModal) return;
    reserveModal.classList.remove('is-open');
    reserveModal.setAttribute('aria-hidden', 'true');
    customSelectControllers.forEach((ctrl) => ctrl.close());
    syncBodyScrollLock();
    if (lastFocusedTrigger && document.contains(lastFocusedTrigger)) {
      lastFocusedTrigger.focus({ preventScroll: true });
    }
    lastFocusedTrigger = null;
  };

  document.querySelectorAll('[data-open-reserve]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openReserveModal();
    });
  });

  closeModalBtn?.addEventListener('click', closeReserveModal);

  reserveModal?.addEventListener('click', (e) => {
    if (e.target === reserveModal) closeReserveModal();
  });

  // Escapeキーでドロップダウン・モーダル・ドロワーを閉じる / Escape 키로 드롭다운·모달·드로어 닫기
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;

    const openDropdown = customSelectControllers.find((ctrl) => ctrl.wrapper.classList.contains('is-open'));
    if (openDropdown) {
      openDropdown.close();
      return;
    }

    if (reserveModal?.classList.contains('is-open')) {
      closeReserveModal();
    } else if (mobileDrawer?.classList.contains('is-open')) {
      closeDrawer();
    }
  });

  /* ==========================================================================
     7. 予約フォームバリデーション＆送信処理 / 예약 폼 유효성 검사 및 제출 처리
     ========================================================================== */
  const reserveForm = document.getElementById('modalReserveForm');
  const formErrorMsg = document.getElementById('formErrorMsg');

  const messages = isEnglish
    ? {
        name: 'Please enter your full name.',
        phone: 'Please enter your phone number.',
        email: 'Please enter a valid email address.',
        course: 'Please select a preferred course.',
        date: 'Please select a reservation date.',
        time: 'Please select a reservation time.',
        success: 'Thank you. Your reservation request has been received. We will contact you shortly to confirm.'
      }
    : {
        name: 'お名前をご入力ください。',
        phone: 'お電話番号をご入力ください。',
        email: '正しいメールアドレスをご入力ください。',
        course: 'ご希望のコースをお選びください。',
        date: 'ご予約日を選択してください。',
        time: 'ご予約時間を選択してください。',
        success: 'ご予約・お問い合わせを受け付けました。店舗からのご連絡をお待ちください。'
      };

  if (reserveForm) {
    const nameInput = reserveForm.querySelector('#reserveName');
    const phoneInput = reserveForm.querySelector('#reservePhone');
    const emailInput = reserveForm.querySelector('#reserveEmail');
    const timeGroup = reserveForm.querySelector('#reserveTimeGroup');

    const clearValidationErrors = () => {
      reserveForm.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
      if (formErrorMsg) formErrorMsg.textContent = '';
    };

    [nameInput, phoneInput, emailInput].forEach((input) => {
      input?.addEventListener('input', () => input.classList.remove('is-invalid'));
    });

    timeGroup?.addEventListener('change', () => {
      timeGroup.classList.remove('is-invalid');
    });

    reserveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearValidationErrors();

      const showError = (msg, targetEl, focusEl = targetEl) => {
        targetEl?.classList.add('is-invalid');
        if (formErrorMsg) formErrorMsg.textContent = msg;
        focusEl?.focus?.();
      };

      if (!nameInput?.value.trim()) {
        showError(messages.name, nameInput);
        return;
      }

      if (!phoneInput?.value.trim()) {
        showError(messages.phone, phoneInput);
        return;
      }

      if (!emailInput?.value.trim() || !emailInput.checkValidity()) {
        showError(messages.email, emailInput);
        return;
      }

      if (!courseSelect?.value) {
        showError(messages.course, courseCtrl?.trigger || courseSelect);
        return;
      }

      if (!dateInput?.value.trim()) {
        showError(messages.date, dateInput);
        return;
      }

      const selectedTime = reserveForm.querySelector('input[name="reserve_time"]:checked');
      if (!selectedTime) {
        showError(messages.time, timeGroup, null);
        return;
      }

      // 送信完了後にフォーム状態を初期化してモーダルを閉じる / 제출 완료 후 폼 초기화 및 모달 닫기
      alert(messages.success);
      reserveForm.reset();
      customSelectControllers.forEach((ctrl) => ctrl.reset());
      datePickerInstance?.clear();
      clearValidationErrors();
      closeReserveModal();
    });
  }

  /* ==========================================================================
     8. 言語切り替え時のスムーズなフェード遷移 / 언어 전환 시 부드러운 페이드 트랜지션
     ========================================================================== */
  const rootEl = document.documentElement;

  // 遷移先ページの到着時にヴェールを滑らかに解除 / 전환 완료 페이지 진입 시 페이드 베일 부드럽게 해제
  if (rootEl.classList.contains('is-lang-entering')) {
    try {
      sessionStorage.removeItem('enn_lang_transition');
    } catch (_) {}
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        rootEl.classList.remove('is-lang-entering');
      });
    });
  }

  // ブラウザの戻る・進む（bfcache）復帰時に遷移状態をリセット / 브라우저 뒤로·앞으로(bfcache) 복귀 시 상태 초기화
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      rootEl.classList.remove('is-lang-leaving', 'is-lang-entering');
    }
  });

  document.querySelectorAll('.hero-lang-switch, .lang-switch, .drawer-lang').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      if (prefersReducedMotion.matches) return;

      e.preventDefault();
      try {
        sessionStorage.setItem('enn_lang_transition', '1');
      } catch (_) {}
      rootEl.classList.add('is-lang-leaving');

      setTimeout(() => {
        window.location.href = href;
      }, 320);
    });
  });

  /* ==========================================================================
     9. ヒーロー縁（えん）の絹糸 5種シーケンス循環制御
        히어로 인연(縁) 비단실 5가지 연출 순환 제어
     ========================================================================== */
  const heroThreadStage = document.getElementById('heroThreadStage');
  if (heroThreadStage && !prefersReducedMotion.matches) {
    const scenes = Array.from(heroThreadStage.querySelectorAll('.hero-thread-scene'));
    if (scenes.length > 0) {
      let currentSceneIdx = 0;
      let cycleTimer = null;
      let isHeroInView = true;

      const playScene = (idx) => {
        scenes.forEach((scene) => scene.classList.remove('is-playing'));
        const nextScene = scenes[idx];
        // SVG再描画でアニメーションを確実にリセット / SVG 리플로우로 애니메이션 깔끔히 재시작
        void nextScene.getBoundingClientRect();
        nextScene.classList.add('is-playing');
      };

      const scheduleNext = () => {
        clearTimeout(cycleTimer);
        if (!isHeroInView || document.hidden) return;
        // 4.8秒描画サイクル + 0.75秒時間差 + 0.35秒の静かな「間」（計5.9秒）後に次の演出へ
        // 4.8초 모션 + 0.75초 호흡 차 + 0.35초 막간 여백(총 5.9초) 후 다음 실 연출로 전환
        cycleTimer = setTimeout(() => {
          currentSceneIdx = (currentSceneIdx + 1) % scenes.length;
          playScene(currentSceneIdx);
          scheduleNext();
        }, 5900);
      };

      playScene(currentSceneIdx);
      scheduleNext();

      // ヒーローが画面外に出たら一時停止して省電力化 / 히어로가 화면 밖으로 나가면 일시 정지
      if ('IntersectionObserver' in window) {
        const heroObserver = new IntersectionObserver((entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          isHeroInView = visible;
          if (visible) {
            scheduleNext();
          } else {
            clearTimeout(cycleTimer);
          }
        }, { threshold: 0.05 });
        heroObserver.observe(heroThreadStage);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          clearTimeout(cycleTimer);
        } else if (isHeroInView) {
          playScene(currentSceneIdx);
          scheduleNext();
        }
      });
    }
  }
});
