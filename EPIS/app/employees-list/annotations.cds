using ListService as service from '../../srv/service';

annotate service.Employees with {
    userId   @title : 'Empleado';
    fullName @title : 'Nombre';
    puesto   @title : 'Puesto PRL';
    centro   @title : 'Centro de servicio';
    actividad @title : 'Actividad';
    servicio @title : 'Servicio';
    location @title : 'Localización';
};

annotate service.Puestos with {
    code @title : 'Identificador';
    name @title : 'Puesto PRL';
};

annotate service.Centros with {
    code @title : 'Identificador';
    name @title : 'Centro de servicio';
};

annotate service.Epis with {
    externalCode @title : 'Identificador';
    externalName @title : 'EPI';
    normativa    @title : 'Normativa';
};

annotate service.EpiAssignments with {
    epi            @title : 'EPI';
    tipo           @title : 'Tipo';
    entregado      @title : 'Entregado';
    fechaEntrega   @title : 'Fecha de entrega';
    fechaCaducidad @title : 'Fecha de caducidad';
    unidades       @title : 'Unidades';
    asignadoPor    @title : 'Asignado por';
    asignadoEn     @title : 'Fecha de asignación';
};

annotate service.Employees with @(
    UI.HeaderInfo : {
        Title          : {
            $Type : 'UI.DataField',
            Value : fullName,
        },
        TypeName       : 'Información de empleado',
        TypeNamePlural : 'Información de empleados',
    },
    UI.SelectionFields : [userId, puesto_code, centro_code],
    UI.LineItem : [
        { $Type : 'UI.DataField', Value : userId, ![@UI.Importance] : #High },
        { $Type : 'UI.DataField', Value : fullName, ![@UI.Importance] : #High },
        { $Type : 'UI.DataField', Value : puesto_code, ![@UI.Importance] : #High },
        { $Type : 'UI.DataField', Value : centro_code },
        { $Type : 'UI.DataField', Value : actividad },
        { $Type : 'UI.DataField', Value : servicio },
        { $Type : 'UI.DataField', Value : location },
    ],
    UI.Facets : [
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'DatosPrincipal',
            Label : 'Datos del empleado',
            Target : '@UI.FieldGroup#DatosPrincipal',
        },
        {
            $Type : 'UI.ReferenceFacet',
            ID : 'EpisAsignados',
            Label : 'EPIs asignados',
            Target : 'assignments/@UI.LineItem',
        },
    ],
    UI.FieldGroup #DatosPrincipal : {
        $Type : 'UI.FieldGroupType',
        Data : [
            { $Type : 'UI.DataField', Value : userId },
            { $Type : 'UI.DataField', Value : fullName },
            { $Type : 'UI.DataField', Value : puesto_code },
            { $Type : 'UI.DataField', Value : centro_code },
            { $Type : 'UI.DataField', Value : servicio },
            { $Type : 'UI.DataField', Value : location },
        ],
    },
);

annotate service.EpiAssignments with @(
    UI.LineItem : [
        { $Type : 'UI.DataField', Value : epi_externalCode, ![@UI.Importance] : #High },
        { $Type : 'UI.DataField', Value : tipo },
        { $Type : 'UI.DataField', Value : entregado },
        { $Type : 'UI.DataField', Value : fechaEntrega },
        { $Type : 'UI.DataField', Value : fechaCaducidad },
        { $Type : 'UI.DataField', Value : unidades },
    ],
);

annotate service.Employees with {
    puesto @(
        Common.Text : puesto.name,
        Common.Text.@UI.TextArrangement : #TextFirst,
        Common.ValueList : {
            $Type : 'Common.ValueListType',
            Label : 'Puestos PRL',
            CollectionPath : 'Puestos',
            Parameters : [
                {
                    $Type : 'Common.ValueListParameterInOut',
                    LocalDataProperty : puesto_code,
                    ValueListProperty : 'code',
                },
                {
                    $Type : 'Common.ValueListParameterDisplayOnly',
                    ValueListProperty : 'name',
                },
            ],
        }
    );
    centro @(
        Common.Text : centro.name,
        Common.Text.@UI.TextArrangement : #TextFirst,
        Common.ValueList : {
            $Type : 'Common.ValueListType',
            Label : 'Centros de servicio',
            CollectionPath : 'Centros',
            Parameters : [
                {
                    $Type : 'Common.ValueListParameterInOut',
                    LocalDataProperty : centro_code,
                    ValueListProperty : 'code',
                },
                {
                    $Type : 'Common.ValueListParameterDisplayOnly',
                    ValueListProperty : 'name',
                },
            ],
        }
    );
};

annotate service.EpiAssignments with {
    epi @(
        Common.Text : epi.externalName,
        Common.Text.@UI.TextArrangement : #TextFirst,
    );
};
