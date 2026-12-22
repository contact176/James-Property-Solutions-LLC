// Instant photo quote form. Progressive enhancement: without this script (or without a Turnstile
// site key) the form stays hidden and the text / call / email options remain.
(function () {
  'use strict';
  var MAX_PHOTOS = 4;
  var MAX_EDGE = 1280;
  var PHONE = '+14634656704';

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'text') node.textContent = attrs[key];
      else if (key === 'className') node.className = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }

  function track(event, detail) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: event }, detail || {})); } catch (e) { /* analytics is optional */ }
  }

  function phoneDigits(value) {
    var d = String(value || '').replace(/\D/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? d : null;
  }

  function validate(values) {
    var errors = {};
    if (!values.photos || !values.photos.length) errors.photos = 'Add at least one photo of the items.';
    else if (values.photos.length > MAX_PHOTOS) errors.photos = 'Add up to ' + MAX_PHOTOS + ' photos.';
    if (String(values.name || '').trim().length < 2) errors.name = 'Enter your name.';
    if (!phoneDigits(values.phone)) errors.phone = 'Enter a 10-digit US phone number.';
    if (String(values.address || '').trim().length < 5) errors.address = 'Enter the pickup address or at least the street and town.';
    if (!values.consent) errors.consent = 'Please agree so Patrick can text or call you about this request.';
    return errors;
  }

  function smsLink(body) {
    return 'sms:' + PHONE + '?&body=' + encodeURIComponent(body);
  }

  function renderResult(container, result) {
    container.textContent = '';
    var children = [];
    if (result.status === 'priced') {
      children.push(el('h3', { text: 'Your estimate' }));
      children.push(el('p', { className: 'quote-price', text: result.display }));
      var list = el('ul', { className: 'quote-lines' });
      (result.lines || []).forEach(function (line) {
        list.appendChild(el('li', {}, [el('span', { text: line.label }), el('span', { text: line.amount })]));
      });
      children.push(list);
      children.push(el('p', { text: 'Most jobs land in this range. Patrick looks at your photos and texts you the exact price before he schedules. If the items don\'t match your photos, Patrick re-prices before loading anything, and you can say no with no charge.' }));
      children.push(el('div', { className: 'quote-actions' }, [
        el('a', { className: 'btn btn-primary', href: smsLink(result.sms), 'data-placement': 'quote-book', text: 'Text Patrick to book' }),
        el('a', { className: 'btn btn-outline', href: 'tel:' + PHONE, 'data-placement': 'quote-result-call', text: 'Call (463) 465-6704' })
      ]));
    } else {
      children.push(el('h3', { text: 'Patrick will price this one himself' }));
      children.push(el('p', { text: result.message }));
      children.push(el('p', { text: 'Your photos are saved. He usually texts back within 30 to 60 minutes at the number you gave.' }));
      children.push(el('div', { className: 'quote-actions' }, [
        el('a', { className: 'btn btn-outline', href: smsLink(result.sms), 'data-placement': 'quote-review-text', text: 'Text Patrick now' })
      ]));
    }
    children.push(el('p', { className: 'quote-ref', text: 'Quote reference: ' + result.ref }));
    children.push(el('p', { className: 'quote-terms', text: 'Free to cancel or reschedule up to 24 hours before your time window. Pay when the job is done.' }));
    children.forEach(function (child) { container.appendChild(child); });
  }

  // A photo that comes out one flat colour is either blank or blocked by the browser's privacy
  // settings (some browsers hand back a white canvas). Either way the AI would see nothing.
  function looksBlank(canvas) {
    try {
      var probe = document.createElement('canvas');
      probe.width = 24; probe.height = 24;
      var ctx = probe.getContext('2d');
      ctx.drawImage(canvas, 0, 0, 24, 24);
      var px = ctx.getImageData(0, 0, 24, 24).data;
      var min = 255, max = 0;
      for (var i = 0; i < px.length; i += 4) {
        var lum = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000;
        if (lum < min) min = lum;
        if (lum > max) max = lum;
      }
      return max - min < 6;
    } catch (e) {
      return true;
    }
  }

  // Resize in the browser: smaller uploads, faster AI, and the copy drops GPS and other photo metadata.
  function shrink(file) {
    if (!window.createImageBitmap) return Promise.reject(new Error('unsupported'));
    return window.createImageBitmap(file).then(function (bitmap) {
      var scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      if (bitmap.close) bitmap.close();
      if (looksBlank(canvas)) return Promise.reject(new Error('blank'));
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error('encode')); }, 'image/jpeg', 0.82);
      });
    });
  }

  function init() {
    var form = document.getElementById('quote-form');
    if (!form) return;
    var sitekey = form.getAttribute('data-sitekey') || '';
    if (!sitekey || sitekey.indexOf('__') === 0) return;

    var result = document.getElementById('quote-result');
    var submit = document.getElementById('q-submit');
    var formError = document.getElementById('q-form-error');
    var previews = document.getElementById('q-previews');
    var photoInput = document.getElementById('q-photos');
    var photos = [];
    var token = '';
    var widgetId = null;
    var requestKey = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : null;
    if (!requestKey) return;
    form.hidden = false;

    window.jpsTurnstileReady = function () {
      widgetId = window.turnstile.render('#q-turnstile', {
        sitekey: sitekey,
        action: 'quote',
        callback: function (t) { token = t; formError.hidden = true; },
        'expired-callback': function () { token = ''; },
        'error-callback': function () { token = ''; }
      });
    };
    // The spam check is heavy (about 1.4 MB and seconds of phone CPU), so it loads only when the
    // visitor gets near the form or touches it, not for everyone who opens the page.
    var turnstileRequested = false;
    function loadTurnstile() {
      if (turnstileRequested) return;
      turnstileRequested = true;
      var script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=jpsTurnstileReady';
      script.async = true;
      document.head.appendChild(script);
    }
    ['focusin', 'pointerdown', 'change'].forEach(function (type) { form.addEventListener(type, loadTurnstile); });
    if (window.IntersectionObserver) {
      var watcher = new window.IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) { watcher.disconnect(); loadTurnstile(); }
      }, { rootMargin: '1200px 0px' });
      watcher.observe(form);
    } else {
      loadTurnstile();
    }

    function showError(field, message) {
      var node = document.getElementById('q-' + field + '-error');
      var input = form.querySelector('[name="' + field + '"]');
      if (node) { node.textContent = message || ''; node.hidden = !message; }
      if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    function clearErrors() {
      ['photos', 'name', 'phone', 'address', 'consent'].forEach(function (f) { showError(f, ''); });
      formError.hidden = true;
    }

    ['name', 'phone', 'address', 'consent'].forEach(function (field) {
      var input = form.querySelector('[name="' + field + '"]');
      if (input) input.addEventListener(field === 'consent' ? 'change' : 'input', function () { showError(field, ''); });
    });

    photoInput.addEventListener('change', function () {
      var files = Array.prototype.slice.call(photoInput.files || [], 0, MAX_PHOTOS);
      photos = [];
      previews.textContent = '';
      showError('photos', (photoInput.files || []).length > MAX_PHOTOS ? 'Only the first ' + MAX_PHOTOS + ' photos will be used.' : '');
      submit.disabled = true;
      Promise.all(files.map(function (file) {
        return shrink(file).then(function (blob) {
          photos.push(blob);
          previews.appendChild(el('img', { src: URL.createObjectURL(blob), alt: 'Selected photo ' + photos.length }));
        }, function (error) {
          showError('photos', error && error.message === 'blank'
            ? 'A photo came out blank in this browser. Try another photo or browser, or text your photos to Patrick at (463) 465-6704.'
            : 'One photo could not be read. Try taking it again or using a JPG.');
        });
      })).then(function () { submit.disabled = false; });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      clearErrors();
      var data = new FormData(form);
      var values = { photos: photos, name: data.get('name'), phone: data.get('phone'), address: data.get('address'), consent: data.get('consent') === 'yes' };
      var errors = validate(values);
      if (!token) { formError.textContent = 'Please wait for the spam check to finish, then try again.'; formError.hidden = false; }
      Object.keys(errors).forEach(function (f) { showError(f, errors[f]); });
      var first = Object.keys(errors)[0];
      if (first) { var input = form.querySelector('[name="' + first + '"]'); if (input) input.focus(); return; }
      if (!token) return;

      var body = new FormData();
      ['name', 'phone', 'address', 'description', 'extra_refrigerant', 'extra_tire', 'extra_mattress', 'extra_screen', 'extra_stairs'].forEach(function (k) { body.set(k, data.get(k) || ''); });
      if (data.get('heavy') === 'yes') body.set('heavy', 'yes');
      body.set('consent', 'yes');
      body.set('request_key', requestKey);
      body.set('cf-turnstile-response', token);
      photos.forEach(function (blob, i) { body.append('photos', blob, 'photo-' + (i + 1) + '.jpg'); });

      submit.disabled = true;
      submit.textContent = 'Looking at your photos…';
      track('quote_submit', { photos: photos.length });
      fetch('/api/quote', { method: 'POST', body: body, credentials: 'same-origin' })
        .then(function (res) { return res.json().then(function (json) { return { res: res, json: json }; }); })
        .then(function (out) {
          if (!out.res.ok || !out.json.ok) {
            var fields = out.json.fields || {};
            Object.keys(fields).forEach(function (f) { showError(f, fields[f]); });
            throw new Error(out.json.error || 'Something went wrong.');
          }
          renderResult(result, out.json);
          form.hidden = true;
          result.hidden = false;
          result.focus();
          track('quote_result', { status: out.json.status });
        })
        .catch(function (error) {
          formError.textContent = (error && error.message ? error.message : 'Something went wrong.') + ' You can also text photos to (463) 465-6704.';
          formError.hidden = false;
          token = '';
          if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
        })
        .then(function () {
          submit.disabled = false;
          submit.textContent = 'Get my price';
        });
    });
  }

  window.JPSQuote = { validate: validate, renderResult: renderResult, phoneDigits: phoneDigits, smsLink: smsLink, looksBlank: looksBlank };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
