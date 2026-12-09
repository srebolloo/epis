namespace clece.lrestilo;

// Datos locales de prueba; se sustituyen por las tablas de SSFFMIRROR al conectar con HANA.

entity Puestos {                                // cust_Puesto_PRL_especifico
  key code : String(32);
  name     : String(90);
}

entity Centros {                                // cust_centro
  key code  : String(128);
  name      : String(255);
  actividad : String(128);                      // cust_Actividad
}

entity Epis {                                   // cust_ListadoEPISParent
  key externalCode : Integer64;
  externalName     : String(128);
  normativa        : String(2000);
}

// EPIs básicas por puesto PRL y actividad (cust_ASOC_EPIS_Detalles, un registro por hueco cust_EPI1..7)
entity EpisBasicasPuesto {
  key puesto    : Association to Puestos;
  key actividad : String(128);
  key epi       : Association to Epis;
}

// EPIs específicas (cust_ASOC_EPISEsp): aplican si el puesto PRL está en cust_PuestoPRL y el centro en cust_Servicio
entity EpiEspPuestos {
  key epi    : Association to Epis;
  key puesto : Association to Puestos;
}

entity EpiEspServicios {
  key epi    : Association to Epis;
  key centro : Association to Centros;
}

// Servicios sobre los que un jefe de servicio puede asignar (EmployeeVisibility)
entity Visibilidad {
  key username : String(100);
  key servicio : String(100);
}

entity Employees {
  key userId  : String(100);
  fullName    : String(100);
  puesto      : Association to Puestos;
  centro      : Association to Centros;
  servicio    : String(100);
  location    : String(100);
  assignments : Association to many EpiAssignments on assignments.employee = $self;
  visibilidad : Association to many Visibilidad on visibilidad.servicio = $self.servicio;
}

entity EpiAssignments {                         // cust_PRL_EPIS_Esp_Detalles
  key employee   : Association to Employees;
  key epi        : Association to Epis;
  tipo           : String(10);                  // BASICA | ESPECIFICA
  entregado      : Boolean default false;
  fechaEntrega   : Date;
  fechaCaducidad : Date;
  unidades       : Integer;
  asignadoPor    : String(100);
  asignadoEn     : Timestamp;
}
