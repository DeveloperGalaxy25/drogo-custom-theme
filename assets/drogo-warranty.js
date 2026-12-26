(() => {
  const FILE_LIMIT = 10 * 1024 * 1024;
  const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
  const ALLOWED_EXTENSIONS = /\.(pdf|jpe?g|png|webp)$/i;

  function init(root) {
    if (root.dataset.warrantyReady === 'true') return;
    root.dataset.warrantyReady = 'true';
    const form = root.querySelector('[data-warranty-form]');
    if (!form) return;
    const productSelect = form.querySelector('[data-product-select]');
    const otherWrap = form.querySelector('[data-other-product]');
    const otherInput = form.querySelector('[name="otherProduct"]');
    const status = form.querySelector('[data-status]');
    const submit = form.querySelector('[data-submit]');
    const spinner = form.querySelector('.drogo-warranty__spinner');
    const success = root.querySelector('[data-success]');

    productSelect?.addEventListener('change', () => {
      const isOther = productSelect.value === 'Other';
      otherWrap.hidden = !isOther;
      otherInput.disabled = !isOther;
      otherInput.required = isOther;
      if (!isOther) otherInput.value = '';
    });

    form.addEventListener('input', (event) => {
      if (event.target.matches('input, select')) event.target.removeAttribute('aria-invalid');
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      status.textContent = '';
      status.className = 'drogo-warranty__status';
      const endpoint = root.dataset.endpoint;
      if (!endpoint || !/^https:\/\/[^/]+\/api\/warranty\/register\/?$/.test(endpoint)) {
        showError('The registration service is not configured correctly.');
        return;
      }
      if (!form.reportValidity()) return;

      const file = form.elements.invoice.files?.[0];
      if (!file) return showError('Please attach your purchase invoice.');
      if (!ALLOWED_TYPES.has(file.type) || !ALLOWED_EXTENSIONS.test(file.name)) {
        return showError('Upload your invoice as a PDF, JPG, PNG or WebP file.');
      }
      if (file.size > FILE_LIMIT) return showError('The invoice must be 10 MB or smaller.');

      const mobile = form.elements.mobileNumber.value.trim();
      if (!/^[+()\d\s.-]{7,20}$/.test(mobile) || mobile.replace(/\D/g, '').length < 7) {
        form.elements.mobileNumber.setAttribute('aria-invalid', 'true');
        return showError('Enter a valid mobile number.');
      }
      if (productSelect.value === 'Other' && !otherInput.value.trim()) {
        otherInput.setAttribute('aria-invalid', 'true');
        return showError('Enter the purchased product name.');
      }

      const data = new FormData(form);
      data.set('customerName', form.elements.customerName.value.trim());
      data.set('orderId', form.elements.orderId.value.trim());
      data.set('mobileNumber', mobile);
      data.set('email', form.elements.email.value.trim());
      data.set('productChoice', productSelect.value);
      if (productSelect.value === 'Other') data.set('otherProduct', otherInput.value.trim());
      else data.delete('otherProduct');

      submit.disabled = true;
      spinner.hidden = false;
      submit.setAttribute('aria-busy', 'true');
      try {
        const response = await fetch(endpoint, { method: 'POST', body: data, mode: 'cors', credentials: 'omit' });
        let result = {};
        try { result = await response.json(); } catch (_) {}
        if (!response.ok || result.success === false || result.error) {
          throw new Error(typeof result.error === 'string' ? result.error : 'We could not submit your registration. Please try again.');
        }
        form.hidden = true;
        success.hidden = false;
        success.querySelector('h2')?.focus?.();
      } catch (error) {
        showError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
      } finally {
        submit.disabled = false;
        spinner.hidden = true;
        submit.removeAttribute('aria-busy');
      }
    });

    function showError(message) {
      status.textContent = message;
      status.classList.add('is-error');
    }
  }

  function start() { document.querySelectorAll('[data-drogo-warranty]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  document.addEventListener('shopify:section:load', (event) => {
    const target = event.target?.matches?.('[data-drogo-warranty]') ? event.target : event.target?.querySelector?.('[data-drogo-warranty]');
    if (target) init(target);
  });
})();