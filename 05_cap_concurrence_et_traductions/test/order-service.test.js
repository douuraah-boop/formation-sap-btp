const cds = require('@sap/cds');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { GET, POST, PATCH } = cds.test(__dirname + '/..');
const base = '/odata/v4/orders';
const langue = (code) => ({ headers: { 'Accept-Language': code } });

// Renvoie le code HTTP et le message, que l'appel réussisse ou échoue.
async function reponse(appel) {
  try {
    const r = await appel;
    return { code: r.status, data: r.data, headers: r.headers };
  } catch (e) {
    return { code: e.response?.status ?? e.status, message: e.response?.data?.error?.message ?? e.message };
  }
}

describe('Données traduites et listes de codes', () => {
  it('donne le libellé du statut et le nom de l\'article en français', async () => {
    const { data } = await GET(`${base}/SalesOrders('5000001')?$expand=Status,Material`, langue('fr'));
    assert.equal(data.Status.name, 'Ouverte');
    assert.equal(data.Material.Name, 'Four professionnel');
  });

  it('donne les mêmes données en anglais', async () => {
    const { data } = await GET(`${base}/SalesOrders('5000001')?$expand=Status,Material`, langue('en'));
    assert.equal(data.Status.name, 'Open');
    assert.equal(data.Material.Name, 'Professional oven');
  });

  it('retombe sur la langue par défaut quand la traduction n\'existe pas', async () => {
    const { data } = await GET(`${base}/SalesOrders('5000001')?$expand=Status,Material`, langue('de'));
    assert.equal(data.Status.name, 'Open');
    assert.equal(data.Material.Name, 'Professional oven');
  });

  it('expose la liste des statuts traduite, avec sa description', async () => {
    const { data } = await GET(`${base}/OrderStatuses?$orderby=code`, langue('fr'));
    assert.deepEqual(data.value.map((s) => s.name), ['Ouverte', 'En cours', 'Terminée']);
    assert.match(data.value[2].descr, /livrée/);
  });

  it('refuse un statut qui n\'existe pas dans la liste de codes', async () => {
    const r = await reponse(POST(`${base}/SalesOrders`, { SalesOrder: '5000010', Customer: 'Test', Material_Material: 'FOUR-PRO-200', Quantity: 1, Status_code: 'Z' }));
    assert.equal(r.code, 400);
  });

  it('refuse un article qui n\'existe pas', async () => {
    const r = await reponse(POST(`${base}/SalesOrders`, { SalesOrder: '5000011', Customer: 'Test', Material_Material: 'INCONNU', Quantity: 1 }));
    assert.equal(r.code, 400);
  });

  it('crée une commande au statut ouvert par défaut', async () => {
    const r = await reponse(POST(`${base}/SalesOrders`, { SalesOrder: '5000012', Customer: 'Test', Material_Material: 'KIT-FILTRES', Quantity: 2 }));
    assert.equal(r.code, 201);
    assert.equal(r.data.Status_code, 'A');
  });
});

describe('Protection contre les modifications concurrentes (ETag)', () => {
  const commande = `${base}/SalesOrders('5000002')`;

  it('renvoie la version de la commande dans l\'en-tête ETag', async () => {
    const r = await GET(commande);
    assert.match(r.headers.etag, /^W\/"/);
    assert.equal(r.headers.etag, r.data['@odata.etag']);
  });

  it('exige la version lue avant toute modification (428)', async () => {
    const r = await reponse(PATCH(commande, { Quantity: 6 }));
    assert.equal(r.code, 428);
  });

  it('accepte la modification avec la bonne version, puis change de version', async () => {
    const lu = await GET(commande);
    const r = await reponse(PATCH(commande, { Quantity: 7 }, { headers: { 'If-Match': lu.headers.etag } }));
    assert.equal(r.code, 200);
    assert.notEqual(r.data['@odata.etag'], lu.headers.etag);
  });

  it('refuse la seconde modification basée sur une version périmée (412)', async () => {
    const lu = await GET(commande);
    const premier = await reponse(PATCH(commande, { Quantity: 8 }, { headers: { 'If-Match': lu.headers.etag } }));
    assert.equal(premier.code, 200);
    const second = await reponse(PATCH(commande, { Quantity: 9 }, { headers: { 'If-Match': lu.headers.etag } }));
    assert.equal(second.code, 412);
    const { data } = await GET(commande);
    assert.equal(Number(data.Quantity), 8);
  });
});
