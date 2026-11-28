const cds = require('@sap/cds');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

// Même démarrage que cds watch : API S/4HANA simulée et base en mémoire.
const { GET, POST, PATCH } = cds.test('serve', 'all', '--with-mocks', '--in-memory').in(__dirname + '/..');
const base = '/odata/v4/contracts';

// Renvoie le code HTTP et le message, que l'appel réussisse ou échoue.
async function reponse(appel) {
  try {
    const r = await appel;
    return { code: r.status, message: null, data: r.data };
  } catch (e) {
    return { code: e.response?.status ?? e.status, message: e.response?.data?.error?.message ?? e.message };
  }
}

const contrat = (Customer, extra = {}) => ({ Customer, StartDate: '2027-06-01', AnnualVolumeMWh: 40, ...extra });

describe('ContractService', () => {
  it('lit les clients depuis l\'API S/4HANA simulée', async () => {
    const { data } = await GET(`${base}/Customers`);
    assert.equal(data.value.length, 4);
  });

  it('transmet le filtre OData à S/4HANA', async () => {
    const { data } = await GET(`${base}/Customers?$filter=BusinessPartnerIsBlocked eq false&$orderby=BusinessPartner`);
    assert.deepEqual(data.value.map((c) => c.BusinessPartner), ['1000101', '1000102', '1000104']);
  });

  it('n\'expose que les champs choisis du Business Partner', async () => {
    const { data } = await GET(`${base}/Customers('1000104')`);
    assert.equal(data.BusinessPartnerFullName, 'Camille Martin');
    assert.equal('LastName' in data, false);
    assert.equal('OrganizationBPName1' in data, false);
  });

  it('refuse toute écriture sur les clients', async () => {
    const r = await reponse(POST(`${base}/Customers`, { BusinessPartner: '1000199' }));
    assert.equal(r.code, 405);
    assert.match(r.message, /read-only/);
  });

  it('crée un contrat et recopie le nom du client depuis S/4HANA', async () => {
    const r = await reponse(POST(`${base}/Contracts`, contrat('1000102')));
    assert.equal(r.code, 201);
    assert.equal(r.data.CustomerName, 'Atelier Mécanique Lefèvre');
  });

  it('ignore un nom de client envoyé par l\'appelant', async () => {
    const r = await reponse(POST(`${base}/Contracts`, contrat('1000101', { CustomerName: 'Nom inventé' })));
    assert.equal(r.code, 201);
    assert.equal(r.data.CustomerName, 'Boulangerie du Port');
  });

  it('refuse un client inconnu dans S/4HANA', async () => {
    const r = await reponse(POST(`${base}/Contracts`, contrat('9999999')));
    assert.equal(r.code, 400);
    assert.match(r.message, /Client 9999999 inconnu/);
  });

  it('refuse un client bloqué dans S/4HANA', async () => {
    const r = await reponse(POST(`${base}/Contracts`, contrat('1000103')));
    assert.equal(r.code, 409);
    assert.match(r.message, /Client 1000103 bloqué/);
  });

  it('refuse de basculer un contrat existant vers un client bloqué', async () => {
    const r = await reponse(PATCH(`${base}/Contracts(6f1c2a10-0002-4c3e-9a51-000000000002)`, { Customer: '1000103' }));
    assert.equal(r.code, 409);
    const { data } = await GET(`${base}/Contracts(6f1c2a10-0002-4c3e-9a51-000000000002)`);
    assert.equal(data.Customer, '1000104');
  });

  it('refuse un volume nul', async () => {
    const r = await reponse(POST(`${base}/Contracts`, contrat('1000101', { AnnualVolumeMWh: 0 })));
    assert.equal(r.code, 400);
  });

  // Le simulateur S/4HANA joue les deux rôles : l'API et l'émetteur des événements métier.
  const contratsDe = async (client) => (await GET(`${base}/Contracts?$filter=Customer eq '${client}'`)).data.value;

  it('événement : un renommage dans S/4HANA met à jour tous les contrats du client', async () => {
    const s4 = await cds.connect.to('API_BUSINESS_PARTNER');
    assert.ok((await contratsDe('1000101')).length >= 2, 'jeu de départ : au moins deux contrats pour 1000101');
    await s4.run(UPDATE(s4.entities.A_BusinessPartner, '1000101').set({ BusinessPartnerFullName: 'Boulangerie du Port SARL' }));
    await s4.emit('BusinessPartner.Changed', { BusinessPartner: '1000101' });
    for (const c of await contratsDe('1000101')) assert.equal(c.CustomerName, 'Boulangerie du Port SARL');
    assert.equal((await contratsDe('1000104'))[0].CustomerName, 'Camille Martin');
  });

  it('événement : un client introuvable dans S/4HANA ne change rien et ne plante pas', async () => {
    const s4 = await cds.connect.to('API_BUSINESS_PARTNER');
    const avant = (await GET(`${base}/Contracts`)).data.value;
    await s4.emit('BusinessPartner.Changed', { BusinessPartner: '9999999' });
    assert.deepEqual((await GET(`${base}/Contracts`)).data.value, avant);
  });

  // Dernier test : la panne simulée reste active jusqu'à la fin du fichier.
  it('transforme une panne de S/4HANA en 503 lisible', async () => {
    const s4 = await cds.connect.to('API_BUSINESS_PARTNER');
    s4.prepend(() => s4.on('READ', () => { throw new Error('connexion refusée'); }));
    const lecture = await reponse(GET(`${base}/Customers`));
    assert.equal(lecture.code, 503);
    assert.match(lecture.message, /S\/4HANA indisponible/);
    const creation = await reponse(POST(`${base}/Contracts`, contrat('1000101')));
    assert.equal(creation.code, 503);
  });
});
