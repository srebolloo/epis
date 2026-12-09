using clece.lrestilo as db from '../db/schema';

@requires: 'authenticated-user'
service ListService @(path: '/odata/v4/list') {
  @readonly
  @restrict: [{ grant: 'READ', where: 'exists visibilidad[username = $user]' }]
  entity Employees as projection on db.Employees {
    *,
    centro.actividad as actividad
  };

  @readonly entity Puestos           as projection on db.Puestos;
  @readonly entity Centros           as projection on db.Centros;
  @readonly entity Epis              as projection on db.Epis;
  @readonly entity EpisBasicasPuesto as projection on db.EpisBasicasPuesto;
  @readonly entity EpiEspPuestos     as projection on db.EpiEspPuestos;
  @readonly entity EpiEspServicios   as projection on db.EpiEspServicios;

  @readonly
  @restrict: [{ grant: 'READ', where: 'exists employee.visibilidad[username = $user]' }]
  entity EpiAssignments as projection on db.EpiAssignments;

  action asignarEpis(
    userIds        : many String,
    epiIds         : many Integer64,
    fechaEntrega   : Date,
    fechaCaducidad : Date,
    unidades       : Integer
  ) returns {
    asignados : Integer;
    omitidos  : Integer;
  };
}
