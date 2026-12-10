import React from 'react';
import { CedulaView } from '../CedulaView';
import { UsuarioActual } from '../../types';
import { PageHeader } from '../../components/ui/DesignSystem';

interface PersonasHubViewProps {
  usuario: UsuarioActual;
  modoPruebas: boolean;
}

export const PersonasHubView: React.FC<PersonasHubViewProps> = ({ usuario, modoPruebas }) => {
  return (
    <div className="space-y-6">
      <PageHeader
        titulo="Consulta de Cédulas e Identificación"
        descripcion="Identidad oficial venezolana vinculada a su estado, municipio, parroquia y ficha censal."
        herramientaId="org-cedula"
      />

      <CedulaView usuario={usuario} modoPruebas={modoPruebas} />
    </div>
  );
};
