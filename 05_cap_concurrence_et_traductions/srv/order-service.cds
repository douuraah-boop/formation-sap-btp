using formation.i18n as m from '../db/schema';

service OrderService @(path: '/odata/v4/orders') {
  @readonly entity Materials     as projection on m.Materials;
  @readonly entity OrderStatuses as projection on m.OrderStatuses;
            entity SalesOrders   as projection on m.SalesOrders;
}

// L'horodatage de modification sert d'ETag : une modification basée sur une version périmée est refusée.
annotate OrderService.SalesOrders with {
  modifiedAt @odata.etag;
}
