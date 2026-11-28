import com.sap.gateway.ip.core.customdev.util.Message
import groovy.json.JsonSlurper

// Reçoit un événement S/4HANA (CloudEvents), prépare la relecture du Business Partner par l'API OData.
Message processData(Message message) {
    def evenement
    try {
        evenement = new JsonSlurper().parseText(message.getBody(String))
    } catch (Exception e) {
        throw new IllegalStateException("Corps de l'événement illisible : JSON attendu", e)
    }

    String type = evenement?.type
    String numero = evenement?.data?.BusinessPartner

    // Seul le changement de Business Partner nous intéresse ; le routeur de l'iFlow ignore le reste.
    boolean ignorer = type != 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1'
    message.setProperty('ignorer', ignorer.toString())
    if (ignorer) return message

    if (!numero) throw new IllegalStateException("Événement sans numéro de Business Partner")

    // Propriété lue par l'adaptateur OData en sortie : A_BusinessPartner('${property.BusinessPartner}').
    message.setProperty('BusinessPartner', numero)
    // En-tête standard de Cloud Integration : le numéro devient cherchable dans la supervision des messages.
    message.setHeader('SAP_ApplicationID', numero)
    return message
}
