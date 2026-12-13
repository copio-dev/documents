import { expect } from '@esm-bundle/chai';
import '../js/lib/shoelace.js';
import '../js/core/register-components.js';
import { store, persister } from '../js/core/store.js';
import { router } from '../js/core/router.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = () => wait(600); // longer than Shoelace dialog show/hide animations

const samplePage = {
  id: 'p1',
  src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
};

function isVisible(slDialog) {
  const base = slDialog.shadowRoot?.querySelector('[part~="base"]');
  return Boolean(slDialog.open && base && !base.hidden);
}

describe('Router ↔ add/edit dialog stay in sync', () => {
  let app;
  let slDialog;

  beforeEach(async () => {
    store.delTable('docs');
    await persister.save();
    router.navigate('/');
    app = document.createElement('copio-app');
    document.body.appendChild(app);
    await app.updateComplete;
    while (app.persister.getStatus() !== 0) {
      await wait(10);
    }
    slDialog = app.querySelector('copio-add-edit-dialog .dialog-add-edit');
  });

  afterEach(async () => {
    app?.remove();
    store.delTable('docs');
    await persister.save();
    router.navigate('/');
    await settle();
  });

  it('closes the edit dialog and returns home after saving (store change must not re-open it)', async () => {
    const docId = 'doc-edit-save-race';
    store.setRow('docs', docId, { name: 'Original', pages: JSON.stringify([samplePage]) });
    await app.updateComplete;

    router.navigate(`/doc/${docId}/edit`);
    await settle();
    expect(isVisible(slDialog)).to.be.true;

    const dialog = app.querySelector('copio-add-edit-dialog');
    dialog.querySelector('.dialog-add-edit-input-name').value = 'Renamed';
    dialog.querySelector('.dialog-add-edit-savebtn').click();
    await settle();

    expect(store.getRow('docs', docId).name).to.equal('Renamed');
    expect(router.getHashPath()).to.equal('/');
    expect(slDialog.open).to.be.false;
  });

  it('re-opening add while the close animation is still running leaves hash and dialog consistent', async () => {
    router.navigate('/add');
    await settle();
    expect(isVisible(slDialog)).to.be.true;

    slDialog.hide(); // user closes — hide animation starts
    await wait(30);
    app.handleAddNew(); // user taps "+" again before the animation finished
    await settle();

    expect(router.getHashPath()).to.equal('/add');
    expect(isVisible(slDialog)).to.be.true;
  });

  it('browser back from #/add closes the dialog', async () => {
    app.handleAddNew();
    await settle();
    expect(router.getHashPath()).to.equal('/add');
    expect(isVisible(slDialog)).to.be.true;

    history.back();
    await settle();

    expect(router.getHashPath()).to.equal('/');
    expect(slDialog.open).to.be.false;
  });

  it('a stale open does not show the dialog after navigating away', async () => {
    router.navigate('/add');
    router.navigate('/');
    await settle();

    expect(router.getHashPath()).to.equal('/');
    expect(slDialog.open).to.be.false;
  });

  it('the add dialog can be opened again after any of the above', async () => {
    router.navigate('/add');
    await settle();
    slDialog.hide();
    await settle();
    expect(router.getHashPath()).to.equal('/');

    app.handleAddNew();
    await settle();
    expect(router.getHashPath()).to.equal('/add');
    expect(isVisible(slDialog)).to.be.true;
  });
});
