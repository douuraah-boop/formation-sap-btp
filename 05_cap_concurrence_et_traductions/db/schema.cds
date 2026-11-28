namespace formation.i18n;

using { managed, sap.common.CodeList } from '@sap/cds/common';

// Liste de codes traduite, équivalent d'une liste de sélection Salesforce avec ses traductions.
entity OrderStatuses : CodeList {
  key code : String(1);
}

// Article dont le nom suit la langue de l'appelant.
entity Materials {
  key Material : String(40);
      Name     : localized String(80);
}

// Commande protégée contre les modifications concurrentes par son horodatage de modification.
entity SalesOrders : managed {
  key SalesOrder : String(10);
      Customer   : String(40) @mandatory;
      Material   : Association to Materials @assert.target;
      Quantity   : Decimal(13, 3) @assert.range: [(0), _];
      Status     : Association to OrderStatuses @assert.target default 'A';
}
