sap.ui.define([
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/Text",
    "sap/m/Label",
    "sap/m/DatePicker",
    "sap/m/StepInput",
    "sap/m/VBox",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/model/json/JSONModel"
], function (Dialog, Button, Table, Column, ColumnListItem, Text, Label, DatePicker, StepInput, VBox,
    MessageToast, MessageBox, JSONModel) {
    "use strict";

    function requestAll(oModel, sPath) {
        return oModel.bindList(sPath).requestContexts(0, 1000).then(function (aCtx) {
            return aCtx.map(function (oCtx) { return oCtx.getObject(); });
        });
    }

    function unique(aValues) {
        return aValues.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    }

    // Los botones de PDF y OpenText son solo visuales; su lógica está pendiente.
    function showResult(oResult) {
        var oResultDialog = new Dialog({
            title: "Asignación completada",
            type: "Message",
            state: "Success",
            content: [
                new Text({
                    text: oResult.asignados + " asignaciones creadas, " + oResult.omitidos +
                        " omitidas (ya asignadas o no aplican al puesto)"
                }).addStyleClass("sapUiSmallMargin")
            ],
            buttons: [
                new Button({
                    text: "Ver PDF",
                    icon: "sap-icon://pdf-attachment",
                    press: function () { MessageToast.show("Pendiente de implementar"); }
                }),
                new Button({
                    text: "Enviar a OpenText",
                    icon: "sap-icon://upload-to-cloud",
                    press: function () { MessageToast.show("Pendiente de implementar"); }
                }),
                new Button({
                    text: "Cerrar",
                    press: function () { oResultDialog.close(); }
                })
            ],
            afterClose: function () { oResultDialog.destroy(); }
        });
        oResultDialog.open();
    }

    return {
        // Asigna EPIs básicas (puesto y actividad) y específicas (puesto y centro) a los empleados seleccionados.
        asignarEpis: function (oBindingContext, aSelectedContexts) {
            var oModel = aSelectedContexts[0].getModel();
            var aUserIds = aSelectedContexts.map(function (c) { return c.getProperty("userId"); });
            var aPuestos = unique(aSelectedContexts.map(function (c) { return c.getProperty("puesto_code"); }));
            var aCentros = unique(aSelectedContexts.map(function (c) { return c.getProperty("centro_code"); }));

            if (aPuestos.length !== 1 || aCentros.length !== 1) {
                MessageBox.warning("Los empleados seleccionados tienen " + aPuestos.length + " puestos PRL y " +
                    aCentros.length + " centros de servicio distintos. Las EPIs dependen de ambos: filtre por un único " +
                    "puesto PRL y centro de servicio para asignarlas.");
                return;
            }
            var sPuesto = aPuestos[0];
            var sCentro = aCentros[0];
            var sActividad = aSelectedContexts[0].getProperty("actividad");

            Promise.all([
                requestAll(oModel, "/Epis"),
                requestAll(oModel, "/EpisBasicasPuesto"),
                requestAll(oModel, "/EpiEspPuestos"),
                requestAll(oModel, "/EpiEspServicios")
            ]).then(function (aData) {
                var aBasicas = aData[1]
                    .filter(function (b) { return b.puesto_code === sPuesto && b.actividad === sActividad; })
                    .map(function (b) { return String(b.epi_externalCode); });
                var aEspPuesto = aData[2]
                    .filter(function (p) { return p.puesto_code === sPuesto; })
                    .map(function (p) { return String(p.epi_externalCode); });
                var aEspCentro = aData[3]
                    .filter(function (s) { return s.centro_code === sCentro; })
                    .map(function (s) { return String(s.epi_externalCode); });

                var aRows = aData[0].reduce(function (aAcc, oEpi) {
                    var sCode = String(oEpi.externalCode);
                    var bBasica = aBasicas.indexOf(sCode) >= 0;
                    var bEspecifica = aEspPuesto.indexOf(sCode) >= 0 && aEspCentro.indexOf(sCode) >= 0;
                    if (bBasica || bEspecifica) {
                        aAcc.push({
                            externalCode: sCode,
                            externalName: oEpi.externalName,
                            normativa: oEpi.normativa,
                            tipo: bBasica ? "Básica" : "Específica",
                            basica: bBasica,
                            selected: true
                        });
                    }
                    return aAcc;
                }, []).sort(function (a, b) {
                    return (b.basica - a.basica) || a.externalName.localeCompare(b.externalName);
                });

                if (!aRows.length) {
                    MessageBox.information("No hay EPIs configuradas para este puesto PRL y centro de servicio.");
                    return;
                }

                var oDialogModel = new JSONModel({ epis: aRows });

                var oAssignButton = new Button({
                    text: "Asignar",
                    type: "Emphasized",
                    press: function () {
                        var aEpiIds = oTable.getSelectedContexts().map(function (c) { return c.getObject().externalCode; });
                        var sEntrega = oEntrega.getValue();
                        var sCaducidad = oCaducidad.getValue();
                        var oAction = oModel.bindContext("/asignarEpis(...)");
                        oAction.setParameter("userIds", aUserIds);
                        oAction.setParameter("epiIds", aEpiIds);
                        if (sEntrega) { oAction.setParameter("fechaEntrega", sEntrega); }
                        if (sCaducidad) { oAction.setParameter("fechaCaducidad", sCaducidad); }
                        oAction.setParameter("unidades", oUnidades.getValue());
                        oDialog.setBusy(true);
                        oAction.execute().then(function () {
                            var oResult = oAction.getBoundContext().getObject();
                            oDialog.close();
                            aSelectedContexts[0].getBinding().refresh();
                            showResult(oResult);
                        }).catch(function (oError) {
                            oDialog.setBusy(false);
                            MessageBox.error(oError.message);
                        });
                    }
                });

                var oTable = new Table({
                    mode: "MultiSelect",
                    columns: [
                        new Column({ header: new Text({ text: "EPI" }) }),
                        new Column({ header: new Text({ text: "Tipo" }), width: "10rem" }),
                        new Column({ header: new Text({ text: "Normativa" }), minScreenWidth: "Tablet", demandPopin: true })
                    ],
                    selectionChange: function () {
                        oAssignButton.setEnabled(oTable.getSelectedItems().length > 0);
                    }
                });
                oTable.bindItems({
                    path: "/epis",
                    template: new ColumnListItem({
                        selected: "{selected}",
                        cells: [
                            new Text({ text: "{externalName}" }),
                            new Text({ text: "{tipo}" }),
                            new Text({ text: "{normativa}" })
                        ]
                    })
                });

                var oEntrega = new DatePicker({ valueFormat: "yyyy-MM-dd", displayFormat: "dd/MM/yyyy", width: "12rem" });
                var oCaducidad = new DatePicker({ valueFormat: "yyyy-MM-dd", displayFormat: "dd/MM/yyyy", width: "12rem" });
                var oUnidades = new StepInput({ min: 1, value: 1, width: "8rem" });

                var oDialog = new Dialog({
                    title: "Asignar EPIs",
                    contentWidth: "48rem",
                    content: [
                        new Text({
                            text: "Empleados seleccionados: " + aUserIds.length + " · Puesto PRL: " + sPuesto +
                                " · Centro: " + sCentro + " · Actividad: " + sActividad
                        }).addStyleClass("sapUiSmallMargin"),
                        oTable,
                        new VBox({
                            items: [
                                new Label({ text: "Fecha de entrega (opcional)", labelFor: oEntrega }),
                                oEntrega,
                                new Label({ text: "Fecha de caducidad (opcional)", labelFor: oCaducidad }).addStyleClass("sapUiTinyMarginTop"),
                                oCaducidad,
                                new Label({ text: "Unidades", labelFor: oUnidades }).addStyleClass("sapUiTinyMarginTop"),
                                oUnidades
                            ]
                        }).addStyleClass("sapUiSmallMargin")
                    ],
                    beginButton: oAssignButton,
                    endButton: new Button({
                        text: "Cancelar",
                        press: function () { oDialog.close(); }
                    }),
                    afterClose: function () { oDialog.destroy(); }
                });

                oDialog.setModel(oDialogModel);
                oDialog.open();
            }).catch(function (oError) {
                MessageBox.error(oError.message);
            });
        }
    };
});
