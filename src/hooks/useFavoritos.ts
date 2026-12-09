import { useEffect, useState, useCallback } from 'react';
import {
  ItemFavorito,
  obtenerFavoritos,
  alternarFavorito,
  eliminarFavorito,
  actualizarNotaFavorito,
  suscribirFavoritos,
} from '../services/favoritosService';

export function useFavoritos() {
  const [favoritos, setFavoritos] = useState<ItemFavorito[]>(() => obtenerFavoritos());

  useEffect(() => {
    setFavoritos(obtenerFavoritos());
    return suscribirFavoritos(() => {
      setFavoritos(obtenerFavoritos());
    });
  }, []);

  const estaGuardado = useCallback(
    (id: string) => favoritos.some((f) => f.id === id),
    [favoritos]
  );

  const toggle = useCallback((item: Omit<ItemFavorito, 'guardadoEn'>) => {
    return alternarFavorito(item);
  }, []);

  const eliminar = useCallback((id: string) => {
    eliminarFavorito(id);
  }, []);

  const editarNota = useCallback((id: string, nota: string) => {
    actualizarNotaFavorito(id, nota);
  }, []);

  return {
    favoritos,
    estaGuardado,
    toggle,
    eliminar,
    editarNota,
  };
}
