namespace formation.vente;

using { managed } from '@sap/cds/common';

// Équivalent Salesforce : Account. Noms repris de l'API S/4HANA A_BusinessPartner.
entity BusinessPartners : managed {
  key BusinessPartner     : String(10);
      BusinessPartnerCategory : String(1) enum { Person = '1'; Organization = '2' } default '2';
      OrganizationBPName1 : String(40) @mandatory;
      SearchTerm1         : String(20);
      SalesOrders         : Association to many SalesOrders on SalesOrders.SoldToParty = $self;
}

// Équivalent Salesforce : Order. Noms repris de l'API S/4HANA A_SalesOrder.
entity SalesOrders : managed {
  key SalesOrder             : String(10);
      SalesOrderType         : String(4) default 'OR';
      SoldToParty            : Association to BusinessPartners @mandatory;
      TransactionCurrency    : String(3) default 'EUR';
      TotalNetAmount         : Decimal(15, 2) default 0;
      OverallSDProcessStatus : String(1) enum { Open = 'A'; InProcess = 'B'; Completed = 'C' } default 'A';
      Items                  : Composition of many SalesOrderItems on Items.SalesOrder = $self;
}

// Équivalent Salesforce : OrderItem, en relation maître-détail avec la commande.
entity SalesOrderItems {
  key SalesOrder        : Association to SalesOrders;
  key SalesOrderItem    : String(6);
      Material          : String(40);
      RequestedQuantity : Decimal(13, 3) @mandatory @assert.range: [(0), _];
      NetAmount         : Decimal(15, 2) default 0;
}
