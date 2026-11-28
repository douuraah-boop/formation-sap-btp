using formation.vente as v from '../db/schema';

// Service OData V4 exposé, équivalent d'une API REST Apex mais généré à partir du modèle.
service SalesService @(path: '/odata/v4/sales') {

  entity BusinessPartners as projection on v.BusinessPartners;

  entity SalesOrders as projection on v.SalesOrders {
    *,
    @readonly TotalNetAmount,
    @readonly OverallSDProcessStatus
  } actions {
    // Action liée à une commande, équivalent d'un bouton qui appelle une méthode Apex.
    action complete() returns SalesOrders;
  };
}
