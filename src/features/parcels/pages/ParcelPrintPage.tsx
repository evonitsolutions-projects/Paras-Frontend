import { PageHeader } from '../../../components/PageHeader';
import { PrintArea } from '../../../components/PrintArea';
import { Spinner } from '../../../components/Spinner';
import { EmptyState } from '../../../components/EmptyState';
import { ParcelReceipt } from '../components/ParcelReceipt';
import { useParcel } from '../components/useParcel';
import { useParams } from 'react-router-dom';
import '../components/parcels.css';

export function ParcelPrintPage() {
  const { id } = useParams();
  const state = useParcel(id);
  return (
    <>
      <PageHeader title="Print Parcel" />
      {state.status === 'loading' && <Spinner label="Loading parcel" />}
      {state.status === 'error' && <div role="alert"><EmptyState title={state.message} /></div>}
      {state.status === 'ready' && (
        <PrintArea title={`LR 24/${state.parcel.id}`}><ParcelReceipt parcel={state.parcel} /></PrintArea>
      )}
    </>
  );
}
