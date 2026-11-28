namespace formation.contrats;

using { cuid, managed } from '@sap/cds/common';

// Contrat de fourniture géré dans CAP, le client reste maître dans S/4HANA.
entity Contracts : cuid, managed {
  Customer        : String(10) @mandatory;
  CustomerName    : String(81) @readonly;
  StartDate       : Date @mandatory;
  AnnualVolumeMWh : Decimal(12, 3) @mandatory @assert.range: [(0), _];
}
