package com.sap.gateway.ip.core.customdev.util

import groovy.transform.CompileStatic

// Classe d'entraînement qui reproduit la partie utile de l'objet Message de Cloud Integration, pour tester les scripts hors tenant.
@CompileStatic
class Message {
    private Object body
    private final Map<String, Object> headers = [:]
    private final Map<String, Object> properties = [:]

    Object getBody() { body }

    // Comme dans Cloud Integration, le corps peut être lu sous la forme demandée.
    def <T> T getBody(Class<T> type) {
        if (body == null) return null
        String texte = body instanceof byte[] ? new String((byte[]) body, 'UTF-8') : body.toString()
        if (type == String) return (T) texte
        if (type == InputStream || type == Reader) return (T) (type == Reader ? new StringReader(texte) : new ByteArrayInputStream(texte.getBytes('UTF-8')))
        return (T) body
    }

    void setBody(Object nouveauCorps) { body = nouveauCorps }

    Map<String, Object> getHeaders() { headers }
    def <T> T getHeader(String nom, Class<T> type) { (T) headers[nom] }
    void setHeader(String nom, Object valeur) { headers[nom] = valeur }

    Map<String, Object> getProperties() { properties }
    Object getProperty(String nom) { properties[nom] }
    void setProperty(String nom, Object valeur) { properties[nom] = valeur }
}
