const cds = require('@sap/cds');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { GET, POST, PATCH, DELETE } = cds.test(__dirname + '/..');
const base = '/odata/v4/sales';

// Renvoie le code HTTP, que l'appel réussisse ou échoue.
async function statut(appel) {
  try { return (await appel).status; } catch (e) { return e.response?.status ?? e.status; }
}

// Renvoie le message d'erreur OData d'un appel qui doit échouer.
async function erreur(appel) {
  try { await appel; return null; } catch (e) { return e.response?.data?.error?.message ?? e.message; }
}

describe('SalesService', () => {
  it('expose les Business Partners chargés depuis les CSV', async () => {
    const { data } = await GET(`${base}/BusinessPartners`);
    assert.equal(data.value.length, 3);
  });

  it('lit une commande avec ses lignes et son client en une requête', async () => {
    const { data } = await GET(`${base}/SalesOrders('5000001')?$expand=Items,SoldToParty`);
    assert.equal(data.Items.length, 2);
    assert.equal(data.SoldToParty.OrganizationBPName1, 'Boulangerie du Port');
  });

  it('exercice 4 : liste les commandes ouvertes du client 1000001 avec leurs lignes', async () => {
    const { data } = await GET(`${base}/SalesOrders?$filter=SoldToParty_BusinessPartner eq '1000001' and OverallSDProcessStatus eq 'A'&$expand=Items`);
    assert.equal(data.value.length, 1);
    assert.equal(data.value[0].SalesOrder, '5000001');
    assert.equal(data.value[0].Items.length, 2);
  });

  it('refuse une commande pour un client inconnu', async () => {
    const appel = () => POST(`${base}/SalesOrders`, { SalesOrder: '5000010', SoldToParty_BusinessPartner: '9999999' });
    assert.equal(await statut(appel()), 400);
    assert.match(await erreur(appel()), /Business Partner 9999999 inconnu/);
  });

  it('calcule le total à partir des lignes et ignore le total envoyé', async () => {
    await POST(`${base}/SalesOrders`, {
      SalesOrder: '5000011',
      SoldToParty_BusinessPartner: '1000003',
      TotalNetAmount: 1,
      Items: [
        { SalesOrderItem: '000010', Material: 'A', RequestedQuantity: 1, NetAmount: 100.25 },
        { SalesOrderItem: '000020', Material: 'B', RequestedQuantity: 2, NetAmount: 50 }
      ]
    });
    const { data } = await GET(`${base}/SalesOrders('5000011')`);
    assert.equal(Number(data.TotalNetAmount), 150.25);
  });

  it('ignore un statut envoyé par le client', async () => {
    await PATCH(`${base}/SalesOrders('5000001')`, { OverallSDProcessStatus: 'C' });
    const { data } = await GET(`${base}/SalesOrders('5000001')`);
    assert.equal(data.OverallSDProcessStatus, 'A');
  });

  it('termine une commande ouverte puis refuse de la terminer deux fois', async () => {
    const { data } = await POST(`${base}/SalesOrders('5000001')/SalesService.complete`, {});
    assert.equal(data.OverallSDProcessStatus, 'C');
    const appel = () => POST(`${base}/SalesOrders('5000001')/SalesService.complete`, {});
    assert.equal(await statut(appel()), 409);
    assert.match(await erreur(appel()), /déjà terminée/);
  });

  it('renvoie 404 pour une commande inexistante', async () => {
    const code = await statut(POST(`${base}/SalesOrders('0000000')/SalesService.complete`, {}));
    assert.equal(code, 404);
  });

  it('exercice 1 : refuse une quantité nulle ou négative', async () => {
    for (const quantite of [0, -1]) {
      const code = await statut(POST(`${base}/SalesOrders`, {
        SalesOrder: '5000030',
        SoldToParty_BusinessPartner: '1000001',
        Items: [{ SalesOrderItem: '000010', Material: 'A', RequestedQuantity: quantite, NetAmount: 10 }]
      }));
      assert.equal(code, 400, `quantité ${quantite}`);
    }
    assert.equal(await statut(GET(`${base}/SalesOrders('5000030')`)), 404);
  });

  it('exercice 1 : refuse une ligne sans quantité', async () => {
    const code = await statut(POST(`${base}/SalesOrders`, {
      SalesOrder: '5000031',
      SoldToParty_BusinessPartner: '1000001',
      Items: [{ SalesOrderItem: '000010', Material: 'A', NetAmount: 10 }]
    }));
    assert.equal(code, 400);
  });

  it('exercice 2 : une commande terminée ne se modifie ni ne se supprime', async () => {
    const commande = `${base}/SalesOrders('5000002')`;
    const ligne = `${commande}/Items(SalesOrder_SalesOrder='5000002',SalesOrderItem='000010')`;
    assert.equal(await statut(PATCH(commande, { TransactionCurrency: 'USD' })), 409);
    assert.match(await erreur(PATCH(commande, { TransactionCurrency: 'USD' })), /Commande terminée/);
    assert.equal(await statut(DELETE(commande)), 409);
    assert.equal(await statut(POST(`${commande}/Items`, { SalesOrderItem: '000020', Material: 'B', RequestedQuantity: 1, NetAmount: 5 })), 409);
    assert.equal(await statut(PATCH(ligne, { NetAmount: 1 })), 409);
    assert.equal(await statut(DELETE(ligne)), 409);
    const { data } = await GET(`${commande}?$expand=Items`);
    assert.equal(data.TransactionCurrency, 'EUR');
    assert.equal(data.Items.length, 1);
    assert.equal(Number(data.TotalNetAmount), 480.5);
  });

  it('exercice 3 : le total suit les lignes ajoutées, modifiées et supprimées seules', async () => {
    const commande = `${base}/SalesOrders('5000040')`;
    const total = async () => Number((await GET(commande)).data.TotalNetAmount);
    await POST(`${base}/SalesOrders`, {
      SalesOrder: '5000040',
      SoldToParty_BusinessPartner: '1000002',
      Items: [{ SalesOrderItem: '000010', Material: 'A', RequestedQuantity: 1, NetAmount: 100 }]
    });
    assert.equal(await total(), 100);
    await POST(`${commande}/Items`, { SalesOrderItem: '000020', Material: 'B', RequestedQuantity: 1, NetAmount: 50.1 });
    assert.equal(await total(), 150.1);
    await PATCH(`${commande}/Items(SalesOrder_SalesOrder='5000040',SalesOrderItem='000010')`, { NetAmount: 70.2 });
    assert.equal(await total(), 120.3);
    await DELETE(`${commande}/Items(SalesOrder_SalesOrder='5000040',SalesOrderItem='000020')`);
    assert.equal(await total(), 70.2);
  });

  it('une commande ouverte reste modifiable', async () => {
    assert.equal(await statut(PATCH(`${base}/SalesOrders('5000040')`, { TransactionCurrency: 'USD' })), 200);
  });
});
