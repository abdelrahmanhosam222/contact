const KEY = 'contacts';
const $ = id => document.getElementById(id);
const modal = new bootstrap.Modal($('contactModal'));
const fields = ['name', 'phone', 'email'];

let contacts = load();
let filter = 'all';
let editId = null;

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(contacts));
  render();
}
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, ch => map[ch]);
}

function render() {
  const q = $('search').value.trim().toLowerCase();
  const shown = contacts.filter(c =>
    (filter === 'all' || c.fav) &&
    fields.some(f => c[f].toLowerCase().includes(q))
  );

  $('count').textContent = `${contacts.length} contacts, ${contacts.filter(c => c.fav).length} favorites`;

  $('list').innerHTML = shown.map(c => {
    const name = escapeHtml(c.name);
    const phone = escapeHtml(c.phone);
    const email = escapeHtml(c.email);
    return `
    <div class="col-md-6">
      <article class="contact ${c.fav ? 'fav' : ''}" data-id="${c.id}">
        <div class="d-flex gap-3">
          <div class="avatar">${escapeHtml(c.name[0].toUpperCase())}</div>
          <div>
            <h2 class="fs-5 mb-1" dir="auto">${name}</h2>
            <div>${phone}</div>
            <div class="text-secondary">${email}</div>
          </div>
        </div>
        <div class="d-flex gap-2 mt-3">
          <a class="icon-btn" href="tel:${phone}" aria-label="Call"><i class="bi bi-telephone"></i></a>
          ${email ? `<a class="icon-btn" href="mailto:${email}" aria-label="Email"><i class="bi bi-envelope"></i></a>` : ''}
          <button class="icon-btn ms-auto" data-action="fav" aria-label="Toggle favorite"><i class="bi bi-star${c.fav ? '-fill' : ''}"></i></button>
          <button class="icon-btn" data-action="edit" aria-label="Edit"><i class="bi bi-pencil"></i></button>
          <button class="icon-btn text-danger" data-action="delete" aria-label="Delete"><i class="bi bi-trash"></i></button>
        </div>
      </article>
    </div>`;
  }).join('') || `<p class="text-center text-secondary py-5">${
    contacts.length ? 'No matching contacts.' : 'No contacts yet. Press "Add Contact" to start.'
  }</p>`;
}

function openModal(contact) {
  editId = contact ? contact.id : null;
  $('contactForm').reset();
  fields.forEach(f => {
    $(f).classList.remove('is-invalid');
    if (contact) $(f).value = contact[f];
  });
  $('modalTitle').textContent = contact ? 'Edit Contact' : 'Add Contact';
  modal.show();
}

function validate(data) {
  const duplicate = contacts.some(c => c.phone === data.phone && c.id !== editId);
  const valid = {
    name: /^[A-Za-z\u0621-\u064A\u064B-\u0652 ]{2,40}$/.test(data.name),
    phone: /^(01[0125]\d{8}|\+\d{8,15})$/.test(data.phone) && !duplicate,
    email: data.email === '' || /^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}$/.test(data.email)
  };
  $('phoneError').textContent = duplicate
    ? 'This phone number is already saved.'
    : 'Enter an Egyptian mobile (11 digits) or +countrycode number.';
  fields.forEach(f => $(f).classList.toggle('is-invalid', !valid[f]));
  return Object.values(valid).every(Boolean);
}

function toast(title) {
  Swal.fire({ icon: 'success', title, timer: 1500, showConfirmButton: false });
}

$('contactForm').addEventListener('submit', e => {
  e.preventDefault();
  const data = {
    name: $('name').value.trim(),
    phone: $('phone').value.replace(/[\s-]/g, ''),
    email: $('email').value.trim()
  };
  if (!validate(data)) return;

  const isEdit = editId !== null;
  if (isEdit) {
    contacts = contacts.map(c => c.id === editId ? { ...c, ...data } : c);
  } else {
    contacts.push({ id: Date.now(), fav: false, ...data });
  }
  save();
  modal.hide();
  toast(isEdit ? 'Contact updated' : 'Contact added');
});

$('list').addEventListener('click', async e => {
  const button = e.target.closest('[data-action]');
  if (!button) return;
  const id = Number(button.closest('[data-id]').dataset.id);
  const contact = contacts.find(c => c.id === id);
  const action = button.dataset.action;

  if (action === 'edit') openModal(contact);

  if (action === 'fav') {
    contact.fav = !contact.fav;
    save();
  }

  if (action === 'delete') {
    const result = await Swal.fire({
      icon: 'warning',
      title: 'Are you sure?',
      text: `Delete ${contact.name}? This can't be undone.`,
      showCancelButton: true,
      confirmButtonText: 'Delete',
      confirmButtonColor: '#d33'
    });
    if (!result.isConfirmed) return;
    contacts = contacts.filter(c => c.id !== id);
    save();
    toast('Contact deleted');
  }
});

document.querySelectorAll('[data-filter]').forEach(tab => {
  tab.addEventListener('click', () => {
    filter = tab.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(t => t.classList.toggle('active', t === tab));
    render();
  });
});

$('addBtn').addEventListener('click', () => openModal());
$('search').addEventListener('input', render);
render();