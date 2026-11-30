import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Spinner } from '../../../components/Spinner';
import { EmptyState } from '../../../components/EmptyState';
import { vehiclesApi } from '../../../api/vehicles';
import { vehicleTypesApi } from '../../../api/vehicleTypes';
import type { Vehicle, VehicleFiles, VehicleInput, VehicleType } from '../../../types/vehicle';
import { errorMessage, isApiError } from '../../../api/http';
import { notify } from '../../../utils/notify';
import { QuickAddModal } from '../../parcels/components/QuickAddModal';
import '../../parcels/components/parcels.css';
import { VehicleForm } from '../components/VehicleForm';
import '../components/vehicles.css';

type State = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; vehicle: Vehicle };

export function VehicleFormPage() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [types, setTypes] = useState<VehicleType[]>([]);
  const [modal, setModal] = useState(false);

  const loadTypes = useCallback(async () => {
    try { setTypes(await vehicleTypesApi.list()); } catch (e) { notify.error(errorMessage(e, 'Could not load vehicle types')); }
  }, []);
  useEffect(() => { void loadTypes(); }, [loadTypes]);
  useEffect(() => {
    if (id === undefined) return;
    let alive = true;
    vehiclesApi.get(Number(id)).then(
      (vehicle) => { if (alive) setState({ status: 'ready', vehicle }); },
      (e: unknown) => { if (alive) setState({ status: 'error', message: errorMessage(e, 'Could not load vehicle') }); },
    );
    return () => { alive = false; };
  }, [id]);

  const save = async (input: VehicleInput, files: VehicleFiles) => {
    try {
      if (editing) await vehiclesApi.update(Number(id), input, files); else await vehiclesApi.create(input, files);
    } catch (e) {
      notify.error(errorMessage(e, 'Could not save vehicle'));
      return;
    }
    notify.success(editing ? 'Vehicle Updated Successfull..' : 'Vehicle Added Successfully.');
    navigate('/vehicles');
  };

  const addType = async (name: string) => {
    try {
      await vehicleTypesApi.create({ name });
    } catch (e) {
      // The legacy screen's text for a repeated name (backend 409).
      notify.error(isApiError(e, 409) ? 'Place Already Exist' : errorMessage(e, 'Could not add vehical'));
      return;
    }
    notify.success('Vehical Added Successfully');
    await loadTypes();
    setModal(false);
  };

  return (
    <>
      <PageHeader
        title={editing ? 'Update Vehicle' : 'Add Vehicle'}
        actions={!editing && <button type="button" className="btn btn--danger" onClick={() => setModal(true)}>Add Vehical</button>}
      />
      {!editing && <VehicleForm types={types} onSubmit={save} />}
      {editing && state.status === 'loading' && <Spinner label="Loading vehicle" />}
      {editing && state.status === 'error' && <EmptyState title={state.message} />}
      {editing && state.status === 'ready' && <VehicleForm key={state.vehicle.id} vehicle={state.vehicle} types={types} onSubmit={save} />}
      {modal && <QuickAddModal title="Add New Vehical" inputLabel="Vehical name" required onAdd={addType} onClose={() => setModal(false)} />}
    </>
  );
}
