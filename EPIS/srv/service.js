import cds from '@sap/cds';

export default class ListService extends cds.ApplicationService {
  init() {
    const { Employees, Centros, EpisBasicasPuesto, EpiEspPuestos, EpiEspServicios, EpiAssignments, Visibilidad } =
      cds.entities('clece.lrestilo');

    this.on('asignarEpis', async (req) => {
      const { userIds, fechaEntrega, fechaCaducidad } = req.data;
      const unidades = req.data.unidades || 1;
      const epiIds = (req.data.epiIds || []).map(Number);
      if (!userIds?.length || !epiIds.length) {
        return req.reject(400, 'Seleccione al menos un empleado y un EPI');
      }
      if (fechaEntrega && fechaCaducidad && fechaCaducidad < fechaEntrega) {
        return req.reject(400, 'La fecha de caducidad no puede ser anterior a la de entrega');
      }

      const employees = await SELECT.from(Employees).columns('userId', 'puesto_code', 'centro_code', 'servicio')
        .where({ userId: { in: userIds } });
      const servicios = new Set((await SELECT.from(Visibilidad).columns('servicio')
        .where({ username: req.user.id })).map((v) => v.servicio));

      // Solo se puede asignar a empleados de los servicios del usuario
      if (employees.length !== new Set(userIds).size || employees.some((e) => !servicios.has(e.servicio))) {
        return req.reject(403, 'Hay empleados que no están bajo su responsabilidad');
      }
      // Las EPIs dependen del puesto PRL y del centro, así que el lote debe compartir ambos
      if (new Set(employees.map((e) => e.puesto_code)).size > 1 || new Set(employees.map((e) => e.centro_code)).size > 1) {
        return req.reject(400, 'Seleccione empleados de un único puesto y centro de servicio');
      }

      const centro = await SELECT.one.from(Centros).columns('code', 'actividad').where({ code: employees[0].centro_code });
      const actividad = centro?.actividad;

      const basicas = new Set((await SELECT.from(EpisBasicasPuesto).columns('puesto_code', 'actividad', 'epi_externalCode')
        .where({ epi_externalCode: { in: epiIds } }))
        .map((b) => `${b.puesto_code}|${b.actividad}|${b.epi_externalCode}`));
      const espPuestos = new Set((await SELECT.from(EpiEspPuestos).columns('puesto_code', 'epi_externalCode')
        .where({ epi_externalCode: { in: epiIds } }))
        .map((a) => `${a.puesto_code}|${a.epi_externalCode}`));
      const espServicios = new Set((await SELECT.from(EpiEspServicios).columns('centro_code', 'epi_externalCode')
        .where({ epi_externalCode: { in: epiIds } }))
        .map((a) => `${a.centro_code}|${a.epi_externalCode}`));
      const existing = new Set((await SELECT.from(EpiAssignments).columns('employee_userId', 'epi_externalCode')
        .where({ employee_userId: { in: userIds }, epi_externalCode: { in: epiIds } }))
        .map((a) => `${a.employee_userId}|${a.epi_externalCode}`));

      const rows = [];
      let omitidos = 0;
      for (const emp of employees) {
        for (const epi of epiIds) {
          const esBasica = basicas.has(`${emp.puesto_code}|${actividad}|${epi}`);
          const esEspecifica = espPuestos.has(`${emp.puesto_code}|${epi}`) && espServicios.has(`${emp.centro_code}|${epi}`);
          if (!(esBasica || esEspecifica) || existing.has(`${emp.userId}|${epi}`)) {
            omitidos++;
            continue;
          }
          rows.push({
            employee_userId: emp.userId,
            epi_externalCode: epi,
            tipo: esBasica ? 'BASICA' : 'ESPECIFICA',
            entregado: !!fechaEntrega,
            fechaEntrega: fechaEntrega || null,
            fechaCaducidad: fechaCaducidad || null,
            unidades,
            asignadoPor: req.user.id,
            asignadoEn: new Date().toISOString()
          });
        }
      }

      if (rows.length) await INSERT.into(EpiAssignments).entries(rows);
      return { asignados: rows.length, omitidos };
    });

    return super.init();
  }
}
