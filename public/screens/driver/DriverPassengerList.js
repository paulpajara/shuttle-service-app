import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../api/axios';

export default function DriverPassengerList({ forceMock = false, mockTrip = null, mockPassengers = [] }) {
  const [loading, setLoading] = useState(false);
  const [trip, setTrip] = useState(mockTrip);
  const [passengers, setPassengers] = useState(mockPassengers || []);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    let mounted = true;
    async function fetchData() {
      setLoading(true);
      try {
        if (forceMock && mockPassengers && mockPassengers.length) {
          setTrip(mockTrip || null);
          setPassengers(mockPassengers);
          setLoading(false);
          return;
        }

        const res = await api.get('/rides');
        if (!mounted) return;
        setTrip(res.data.trip || null);
        setPassengers(res.data.passengers || []);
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
    return passengers.filter(p => {
      // status filter
      if (statusFilter && statusFilter !== 'ALL') {
        if ((p.status || '').toUpperCase() !== statusFilter) return false;
      }

      // search filter (name, seat, pickup/stop)
      if (!q) return true;
      const name = (p.name || '').toLowerCase();
      const seat = String(p.seat || '').toLowerCase();
      const pickup = (p.pickup || '').toLowerCase();
      return name.includes(q) || seat.includes(q) || pickup.includes(q);
    });
  }, [search, passengers, statusFilter]);

  const boardedCount = useMemo(() => passengers.filter(p => p.status === 'BOARDED').length, [passengers]);

  async function updateStatus(rideId, action) {
    if (!rideId) return;

    // optimistic update
    setPassengers(prev => prev.map(p => p.id === rideId ? { ...p, status: action === 'board' ? 'BOARDED' : action === 'complete' ? 'COMPLETED' : p.status } : p));

    try {
      if (action === 'board') await api.post(`/rides/${rideId}/board`);
      if (action === 'complete') await api.post(`/rides/${rideId}/complete`);
    } catch (err) {
      console.warn('updateStatus failed', err?.message || err);
      Alert.alert('Update failed', err?.response?.data?.error || err?.message || 'Could not update status');
      // rollback: try re-fetch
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

  return (
    <View style={{ flex: 1, backgroundColor: '#f2f4f7' }}>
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
        {['ALL', 'NOT_BOARDED', 'BOARDED', 'CANCELLED', 'COMPLETED'].map(s => (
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
            <Text style={{ color: statusFilter === s ? 'white' : '#333', fontWeight: statusFilter === s ? '700' : '600', fontSize: 12 }}>{s.replace('_', ' ')}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {!loading && passengers.length === 0 && (
        <View style={{ marginHorizontal: 10, padding: 10 }}>
          <Text style={{ fontWeight: '700', color: '#c0392b' }}>No passengers found</Text>
          <Text style={{ marginTop: 6 }}>passengers.length: {passengers.length}</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item, index }) => (
            <View style={{ flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 10, marginBottom: 10, borderRadius: 6, padding: 12, borderWidth: 1, borderColor: '#e6e6e6', alignItems: 'center' }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#3d2fff', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: 'white', fontWeight: '800', fontSize: 16 }}>{item.seat ?? String(index + 1)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.name}</Text>
                <Text style={{ marginTop: 4, color: '#333' }}>Pick-Up: {item.pickup}</Text>
                <Text style={{ marginTop: 4, color: '#666', fontWeight: '700' }}>Status: {item.status}</Text>
              </View>
              <View style={{ marginLeft: 8 }}>
                {item.status === 'NOT_BOARDED' && (
                  <TouchableOpacity onPress={() => updateStatus(item.id, 'board')} style={{ backgroundColor: '#2ecc71', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 }}>
                    <Text style={{ color: 'white', fontWeight: '700' }}>BOARD</Text>
                  </TouchableOpacity>
                )}
                {item.status === 'BOARDED' && (
                  <TouchableOpacity onPress={() => updateStatus(item.id, 'complete')} style={{ backgroundColor: '#e67e22', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 }}>
                    <Text style={{ color: 'white', fontWeight: '700' }}>COMPLETE</Text>
                  </TouchableOpacity>
                )}
                {item.status === 'CANCELLED' && (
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
    </View>
  );
}
