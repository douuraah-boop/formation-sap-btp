import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonOutput
import groovy.transform.Field
import groovy.xml.XmlSlurper

// Correspondance entre le statut global de la commande S/4HANA et le statut d'une commande Salesforce ; @Field la rend visible dans processData.
@Field final Map<String, String> STATUTS = [A: 'Draft', B: 'Activated', C: 'Activated']

// Transforme une commande de vente S/4HANA (XML) en commande Salesforce (JSON), montants calculés au centime près.
Message processData(Message message) {
    def commande = new XmlSlurper().parseText(message.getBody(String))

    String numero = commande.SalesOrder.text()
    String client = commande.SoldToParty.text()
    String statutS4 = commande.OverallSDProcessStatus.text()
    if (!numero || !client) throw new IllegalStateException("Commande incomplète : SalesOrder et SoldToParty sont obligatoires")
    String statut = STATUTS[statutS4]
    if (!statut) throw new IllegalStateException("Statut S/4HANA inconnu : '${statutS4}'")

    def lignes = commande.to_Item.A_SalesOrderItem.collect { ligne ->
        [
            productCode: ligne.Material.text(),
            quantity   : new BigDecimal(ligne.RequestedQuantity.text() ?: '0'),
            netAmount  : new BigDecimal(ligne.NetAmount.text() ?: '0')
        ]
    }

    // BigDecimal et non double : 0.10 + 0.20 doit donner 0.30, pas 0.30000000000000004.
    BigDecimal total = lignes.sum(BigDecimal.ZERO) { it.netAmount } as BigDecimal

    def commandeSalesforce = [
        OrderNumber__c      : numero,
        AccountExternalId__c: client,
        Status              : statut,
        TotalAmount__c      : total.setScale(2),
        Items               : lignes
    ]

    message.setBody(JsonOutput.toJson(commandeSalesforce))
    message.setHeader('Content-Type', 'application/json')
    message.setProperty('nombreDeLignes', lignes.size())
    return message
}
