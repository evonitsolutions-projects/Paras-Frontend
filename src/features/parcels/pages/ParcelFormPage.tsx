import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Spinner } from '../../../components/Spinner';
import { EmptyState } from '../../../components/EmptyState';
import { citiesApi } from '../../../api/cities';
import { materialsApi } from '../../../api/materials';
import { parcelsApi } from '../../../api/parcels';
import { isApiError } from '../../../api/http';
import type { ParcelInput } from '../../../types/parcel';
import { notify } from '../../../utils/notify';
import { sameText } from '../../../utils/text';
import { ParcelForm } from '../components/ParcelForm';
import { QuickAddModal } from '../components/QuickAddModal';
import { useLookups } from '../components/useLookups';
import { useParcel } from '../components/useParcel';
import '../components/parcels.css';

type Modal = 'city' | 'material' | null;

/** Validation (422), conflict and not-found errors carry a useful backend message; anything else keeps the legacy text. */
const saveError = (e: unknown, legacy: string) => (isApiError(e) && e.status >= 400 && e.status < 500 ? e.message : legacy);

export function ParcelFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const state = useParcel(id);
  const lookups = useLookups();
  const editing = id !== undefined;
  const [modal, setModal] = useState<Modal>(null);
  const [formKey, setFormKey] = useState(0);

  const save = async (input: ParcelInput) => {
    try {
      if (editing) await parcelsApi.update(Number(id), input); else await parcelsApi.create(input);
    } catch (e) {
      notify.error(saveError(e, editing ? 'Error while Updating data' : 'Failed To Add Parcel Details.'));
      return;
    }
    if (editing) {
      notify.success('Parcel Data Updated Successfully.');
      navigate('/parcels');
    } else {
      notify.success('Your Parcel Details Added Successfully');
      setFormKey((k) => k + 1);
    }
  };

  const addCity = async (name: string) => {
    try { await citiesApi.create({ name: name.trim() }); } catch (e) { notify.error(saveError(e, 'Place Already Exist')); return; }
    notify.success('Place Added Successfully');
    await lookups.reload();
    setModal(null);
  };

  const addMaterial = async (name: string) => {
    if (!name.trim()) { notify.error('Type Material Name'); return; }
    try {
      if ((await materialsApi.list()).some((m) => sameText(m.name, name))) { notify.error('Material Already Exist'); return; }
      await materialsApi.create({ name: name.trim() });
    } catch (e) {
      notify.error(saveError(e, 'Could not add the material'));
      return;
    }
    notify.success('Material Added Successfully');
    await lookups.reload();
    setModal(null);
  };

  const shared = { cities: lookups.cities, materials: lookups.materials, onSubmit: save };

  return (
    <>
      <PageHeader
        title={editing ? 'Update Parcel Details' : 'Add Parcel'}
        actions={!editing && (
          <>
            <button type="button" className="btn" onClick={() => setModal('city')}>Add City</button>
            <button type="button" className="btn" onClick={() => setModal('material')}>Add Material</button>
            <Link to="/members" className="btn">Add Member</Link>
          </>
        )}
      />
      {!editing && <ParcelForm key={formKey} mode="add" {...shared} />}
      {editing && state.status === 'loading' && <Spinner label="Loading parcel" />}
      {editing && state.status === 'error' && <div role="alert"><EmptyState title={state.message} /></div>}
      {editing && state.status === 'ready' && <ParcelForm key={state.parcel.id} mode="update" parcel={state.parcel} {...shared} />}
      {modal === 'city' && <QuickAddModal title="Add New City" inputLabel="City name" required onAdd={addCity} onClose={() => setModal(null)} />}
      {modal === 'material' && <QuickAddModal title="Add New Material" inputLabel="Material name" onAdd={addMaterial} onClose={() => setModal(null)} />}
    </>
  );
}
