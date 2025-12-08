import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../api/axios';
import DriverBoardPassenger from './DriverBoardPassenger';



export default function DriverPassengerList({ route, navigation, forceMock = false, mockTrip = null, mockPassengers = [] }) {
  const [loading, setLoading] = useState(false);
  const trip = route?.params?.trip || mockTrip;
  const passengers = route?.params?.passengers || mockPassengers;
  const [filteredPassengers, setFilteredPassengers] = useState(passengers);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [selectedPassenger, setSelectedPassenger] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    // If we have passengers from route params, use those (preview mode)
    if (passengers && passengers.length > 0) {
      setFilteredPassengers(passengers);
      setLoading(false);
      return;
    }

    // helper to normalize ride -> passenger shape used by this UI
    const mapRidesToPassengers = (rides) => rides.map((r, idx) => {
      const passenger = r.passenger || r.passengerName || {};
      return {
        id: r._id || r.id || `ride_${idx}`,
        name: (passenger.name) || r.name || String(passenger) || 'Unknown',
        seat: r.seat || r.seatNumber || String(idx + 1),
        pickup: r.pickupStop || r.pickup || r.pickupStopName || '',
        status: (r.status || '').toString(),
      };
    });

    async function fetchData() {
      setLoading(true);
      try {
        if (forceMock && mockPassengers && mockPassengers.length) {
          setFilteredPassengers(mockPassengers);
          setLoading(false);
          return;
        }

        try {
          const res = await api.get('/rides');
          if (!mounted) return;

          if (res.data && (res.data.passengers || res.data.trip)) {
            setFilteredPassengers(res.data.passengers || []);
            return;
          }

          if (res.data && Array.isArray(res.data.rides)) {
            const rides = res.data.rides;
            setFilteredPassengers(mapRidesToPassengers(rides));
            return;
          }
        } catch (err) {
          console.debug('GET /rides failed or not-driver endpoint', err?.response?.status || err?.message || err);
        }

        try {
          const a = await api.get('/assignments');
          if (!mounted) return;
          const assignments = (a.data && a.data.assignments) || [];

          if (assignments[0] && assignments[0]._id) {
            try {
              const r = await api.get('/rides', { params: { tripId: assignments[0]._id } });
              if (!mounted) return;
              if (r.data && r.data.passengers) {
                setFilteredPassengers(r.data.passengers);
                return;
              }
              if (r.data && Array.isArray(r.data.rides)) {
                setFilteredPassengers(mapRidesToPassengers(r.data.rides));
                return;
              }
            } catch (err) {
              console.debug('GET /rides?tripId failed', err?.message || err);
            }
          }

          setFilteredPassengers([]);
        } catch (err) {
          console.warn('DriverPassengerList fetchData failed', err?.message || err);
        }
      } catch (err) {
        console.warn('DriverPassengerList fetchData failed', err?.message || err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchData();
    return () => { mounted = false; };
  }, [forceMock, mockPassengers, mockTrip]);

  const filtered = useMemo(() => {
    const q = (search || '').trim().toLowerCase();
    return filteredPassengers.filter(p => {
      // status filter (booked, boarded, cancelled, completed)
      if (statusFilter && statusFilter !== 'ALL') {
        if (((p.status || '').toString().toLowerCase()) !== statusFilter.toString().toLowerCase()) return false;
      }

      // search filter (name, seat, pickup/stop)
      if (!q) return true;
      const name = (p.name || '').toLowerCase();
      const seat = String(p.seat || '').toLowerCase();
      const pickup = (p.pickup || '').toLowerCase();
      return name.includes(q) || seat.includes(q) || pickup.includes(q);
    });
  }, [search, filteredPassengers, statusFilter]);

  const boardedCount = useMemo(() => filteredPassengers.filter(p => (p.status || '').toString().toLowerCase() === 'boarded').length, [filteredPassengers]);

  async function updateStatus(rideId, action) {
    if (!rideId) return;

    setPassengers(prev => prev.map(p => p.id === rideId ? { ...p, status: action === 'board' ? 'boarded' : action === 'complete' ? 'completed' : p.status } : p));

    // In preview/mock mode, don't call the backend - just update local state
    if (forceMock) return;

    try {
      if (action === 'board') await api.post(`/rides/${rideId}/board`);
      if (action === 'complete') await api.post(`/rides/${rideId}/complete`);
    } catch (err) {
      console.warn('updateStatus failed', err?.message || err);
      Alert.alert('Update failed', err?.response?.data?.error || err?.message || 'Could not update status');
      try {
        setLoading(true);
        const res = await api.get('/rides');
        setTrip(res.data.trip || null);
        setPassengers(res.data.passengers || []);
      } catch (_) {
        // ignore
      } finally {
        setLoading(false);
      }
    }
  }


  /*  UI Rendering */
  const renderHeader = () => (
    <View>
      <View style={{ padding: 12, backgroundColor: '#2b6cb0' }}>
        <View style={{ alignItems: 'center', marginBottom: 8 }}>
          <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>Passenger List</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ color: 'white', fontWeight: '700' }}>TRIP: {trip?.origin ?? '—'} → {trip?.destination ?? '—'}</Text>
            <Text style={{ color: 'white', fontWeight: '700', marginTop: 2 }}>STATUS: {trip?.status ?? '—'}</Text>
          </View>
          <Text style={{ color: 'white', fontWeight: '700' }}>{boardedCount}/{passengers.length} Boarded</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', margin: 10, borderRadius: 6, paddingLeft: 10, paddingRight: 10 }}>
        <TextInput placeholder="SEARCH PASSENGERS..." placeholderTextColor="#666" style={{ flex: 1, height: 40 }} value={search} onChangeText={setSearch} />
        <Ionicons name="search" size={18} color="#333" />
      </View>

      {/* Status filter buttons */}
      <View style={{ flexDirection: 'row', marginHorizontal: 10, marginBottom: 8, alignItems: 'center' }}>
        {['ALL', 'booked', 'boarded', 'cancelled', 'completed'].map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => setStatusFilter(s)}
            style={{
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 6,
              marginRight: 8,
              backgroundColor: statusFilter === s ? '#3d2fff' : '#eef2ff'
            }}
          >
            <Text style={{ color: statusFilter === s ? 'white' : '#333', fontWeight: statusFilter === s ? '700' : '600', fontSize: 12 }}>{s === 'ALL' ? s : s.toUpperCase().replace('_', ' ')}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f2f4f7' }}>
      {loading && filteredPassengers.length === 0 ? (
        <ActivityIndicator size="large" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListHeaderComponent={renderHeader}
          renderItem={({ item, index }) => (
            <View style={{ flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 10, marginBottom: 10, borderRadius: 6, padding: 12, borderWidth: 1, borderColor: '#e6e6e6', alignItems: 'center' }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#3d2fff', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>{item.seat ?? String(index + 1)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.name}</Text>
                <Text style={{ marginTop: 4, color: '#333' }}>Pick-Up: {item.pickup}</Text>
                <Text style={{ marginTop: 4, color: '#666', fontWeight: '700' }}>Status: {(item.status || '').toString().toUpperCase()}</Text>
              </View>
              <View style={{ marginLeft: 8 }}>
                {(item.status || '').toString().toLowerCase() === 'booked' && (
                  <TouchableOpacity onPress={() => { setSelectedPassenger(item); setShowBoardModal(true); }} style={{ backgroundColor: '#2ecc71', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 }}>
                    <Text style={{ color: 'white', fontWeight: '700' }}>BOARD</Text>
                  </TouchableOpacity>
                )}
                {(item.status || '').toString().toLowerCase() === 'boarded' && (
                  <TouchableOpacity onPress={() => updateStatus(item.id, 'complete')} style={{ backgroundColor: '#e67e22', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 }}>
                    <Text style={{ color: 'white', fontWeight: '700' }}>COMPLETE</Text>
                  </TouchableOpacity>
                )}
                {(item.status || '').toString().toLowerCase() === 'cancelled' && (
                  <View style={{ backgroundColor: '#c0392b', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 }}>
                    <Text style={{ color: 'white', fontWeight: '700' }}>CANCELLED</Text>
                  </View>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={() => (
            <View style={{ padding: 12, margin: 12, backgroundColor: '#fff', borderRadius: 6 }}>
              <Text style={{ color: '#c0392b', fontWeight: '700' }}>No items to display</Text>
              <Text style={{ color: '#666' }}>{JSON.stringify(filtered)}</Text>
            </View>
          )}
        />
      )}

      {/* Board passenger modal */}
      <Modal transparent animationType="fade" visible={showBoardModal} onRequestClose={() => setShowBoardModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          {/* backdrop clickable area to dismiss */}
          <TouchableOpacity style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} activeOpacity={1} onPress={() => { setShowBoardModal(false); setSelectedPassenger(null); }} />

          <DriverBoardPassenger
            passenger={selectedPassenger}
            loading={modalLoading}
            onConfirm={async (p) => {
              if (!p || !p.id) {
                setShowBoardModal(false);
                setSelectedPassenger(null);
                return;
              }
              setModalLoading(true);
              try {
                await updateStatus(p.id, 'board');
              } finally {
                setModalLoading(false);
                setShowBoardModal(false);
                setSelectedPassenger(null);
              }
            }}
            onCancel={() => {
              setShowBoardModal(false);
              setSelectedPassenger(null);
            }}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}
