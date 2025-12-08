import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Button, FlatList, StyleSheet, TouchableOpacity, Dimensions, ScrollView, PanResponder, GestureHandlerRootView } from 'react-native';
import Svg, { Polyline, Circle, Text as SvgText, G } from 'react-native-svg';
import { api } from '../../api/axios';
import { getSocket } from '../../api/socket';
import routeGeojson from '../../mocks/routeGeojson';

/**
 * DriverLiveMap
 * Displays route stops and current shuttle position.
 * Uses a list-based UI that works on all platforms (web, iOS, Android).
 */
export default function DriverLiveMap({ route, navigation, forceMock = false, mockGeojson = null }) {
  const trip = route?.params?.trip || null;
  const [stops, setStops] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(1);
  const scrollViewRef = useRef(null);
  const lastDistanceRef = useRef(0);

  /**
   * Sample checkpoints from GeoJSON LineString coordinates.
   * Extracts every Nth coordinate to reduce complexity and create stop markers.
   * Always includes the last coordinate.
   */
  function sampleCheckpoints(coords, sampleRate = 12) {
    if (!coords || coords.length === 0) return [];
    const sampled = [];
    for (let i = 0; i < coords.length; i += sampleRate) {
      const [lng, lat] = coords[i];
      sampled.push({ 
        name: `Stop ${sampled.length + 1}`, 
        lat, 
        lng, 
        index: sampled.length 
      });
    }
    // Always include the last coordinate
    if (coords.length % sampleRate !== 0) {
      const [lng, lat] = coords[coords.length - 1];
      sampled.push({ 
        name: `Stop ${sampled.length + 1}`, 
        lat, 
        lng, 
        index: sampled.length 
      });
    }
    return sampled;
  }

  /**
   * Load stops from trip data, mock GeoJSON, or bundled route GeoJSON.
   * Tries three data sources in priority order:
   * 1. Real trip data from backend (trip.route.stops)
   * 2. Mock GeoJSON with Point features (if forceMock enabled)
   * 3. Sampled checkpoints from bundled routeGeojson
   */
  useEffect(() => {
    setLoading(true);
    try {
      // Priority 1: Real trip data from backend
      if (trip && trip.route && Array.isArray(trip.route.stops)) {
        const s = trip.route.stops.map((st, i) => ({ 
          name: st.name || `Stop ${i + 1}`, 
          lat: st.lat, 
          lng: st.lng, 
          index: i 
        }));
        setStops(s);
        setLoading(false);
        return;
      }

      // Priority 2: Mock GeoJSON with Point features
      if (forceMock && mockGeojson) {
        try {
          const points = [];
          const pts = mockGeojson.features?.filter(f => f.geometry?.type === 'Point') || [];
          pts.forEach((f, i) => {
            const [lng, lat] = f.geometry.coordinates || [];
            points.push({ 
              name: f.properties?.name || `Stop ${i + 1}`, 
              lat, 
              lng, 
              index: i 
            });
          });
          setStops(points);
          setLoading(false);
          return;
        } catch (err) {
          console.warn('Failed to parse mockGeojson:', err);
        }
      }

      // Priority 3: Sampled checkpoints from bundled route GeoJSON
      if (routeGeojson && routeGeojson.geometry?.type === 'LineString') {
        const coords = routeGeojson.geometry.coordinates || [];
        const sampled = sampleCheckpoints(coords, 12);
        setStops(sampled);
        setLoading(false);
        return;
      }

      setStops([]);
    } finally {
      setLoading(false);
    }
  }, [trip, forceMock, mockGeojson]);

  const currentStop = stops[currentIndex] || null;

  /**
   * Calculate map bounds from all stops.
   * Computes min/max latitude and longitude with padding to ensure all stops are visible.
   */
  const mapBounds = useMemo(() => {
    if (stops.length === 0) return null;
    const lats = stops.map(s => s.lat);
    const lngs = stops.map(s => s.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padding = 0.001;
    return { minLat: minLat - padding, maxLat: maxLat + padding, minLng: minLng - padding, maxLng: maxLng + padding };
  }, [stops]);

  /**
   * Convert latitude/longitude coordinates to SVG pixel coordinates.
   * Maps geographic bounds to the SVG canvas dimensions.
   */
  const latLngToSvg = (lat, lng) => {
    if (!mapBounds) return { x: 0, y: 0 };
    const svgWidth = 320;
    const svgHeight = 300;
    const x = ((lng - mapBounds.minLng) / (mapBounds.maxLng - mapBounds.minLng)) * svgWidth;
    const y = svgHeight - ((lat - mapBounds.minLat) / (mapBounds.maxLat - mapBounds.minLat)) * svgHeight;
    return { x, y };
  };

  /**
   * Get route line coordinates in SVG format.
   * Converts all GeoJSON LineString coordinates to SVG polyline points string.
   */
  const routeLinePoints = useMemo(() => {
    if (!routeGeojson || routeGeojson.geometry?.type !== 'LineString') return [];
    return routeGeojson.geometry.coordinates.map(([lng, lat]) => {
      const { x, y } = latLngToSvg(lat, lng);
      return `${x},${y}`;
    }).join(' ');
  }, [routeGeojson, mapBounds]);

  /**
   * Navigate to the next stop in the route.
   * Increments currentIndex if not at the end of the stops array.
   */
  const handleNextStop = () => {
    if (currentIndex < stops.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  /**
   * Navigate to the previous stop in the route.
   * Decrements currentIndex if not at the beginning of the stops array.
   */
  const handlePrevStop = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Loading route...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()} 
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Map</Text>
      </View>

      {/* SVG Map Visualization */}
      <ScrollView
        ref={scrollViewRef}
        scrollEnabled={true}
        pinchGestureEnabled={true}
        maximumZoomScale={3}
        minimumZoomScale={0.5}
        showsHorizontalScrollIndicator={true}
        showsVerticalScrollIndicator={true}
        style={styles.mapContainer}
        contentContainerStyle={styles.mapContentContainer}
      >
        <Svg 
          width={320 * scale} 
          height={300 * scale} 
          viewBox="0 0 320 300"
          onStartShouldSetResponder={() => true}
          onResponderGrant={(evt) => {
            if (evt.nativeEvent.touches.length === 2) {
              const touch1 = evt.nativeEvent.touches[0];
              const touch2 = evt.nativeEvent.touches[1];
              const distance = Math.hypot(
                touch2.pageX - touch1.pageX,
                touch2.pageY - touch1.pageY
              );
              lastDistanceRef.current = distance;
            }
          }}
          onResponderMove={(evt) => {
            if (evt.nativeEvent.touches.length === 2) {
              const touch1 = evt.nativeEvent.touches[0];
              const touch2 = evt.nativeEvent.touches[1];
              const distance = Math.hypot(
                touch2.pageX - touch1.pageX,
                touch2.pageY - touch1.pageY
              );
              const scaleFactor = distance / lastDistanceRef.current;
              const newScale = Math.max(0.5, Math.min(3, scale * scaleFactor));
              setScale(newScale);
              lastDistanceRef.current = distance;
            }
          }}
        >
          {/* Route Line */}
          {routeLinePoints && (
            <Polyline
              points={routeLinePoints}
              stroke="#3498db"
              strokeWidth={2 / scale}
              fill="none"
            />
          )}
          {/* Stop Markers */}
          {stops.map((stop, idx) => {
            const { x, y } = latLngToSvg(stop.lat, stop.lng);
            const isActive = idx === currentIndex;
            return (
              <G key={`stop-${idx}`}>
                <Circle
                  cx={x}
                  cy={y}
                  r={isActive ? 10 : 6}
                  fill={isActive ? '#2ecc71' : '#e74c3c'}
                  stroke="#fff"
                  strokeWidth={2 / scale}
                />
                <SvgText
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dy="0.3em"
                  fontSize={10 / scale}
                  fontWeight="bold"
                  fill="#fff"
                >
                  {idx + 1}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      </ScrollView>

      {/* Current Stop Header */}
      {currentStop && (
        <View style={styles.currentStopHeader}>
          <Text style={styles.stopName}>{currentStop.name}</Text>
          <Text style={styles.coordinates}>
            {currentStop.lat.toFixed(5)}, {currentStop.lng.toFixed(5)}
          </Text>
          <Text style={styles.progress}>
            {currentIndex + 1} of {stops.length}
          </Text>
        </View>
      )}

      {/* Navigation Controls */}
      <View style={styles.controls}>
        <Button
          title="← Previous"
          onPress={handlePrevStop}
          disabled={currentIndex === 0}
        />
        <Button
          title="Next →"
          onPress={handleNextStop}
          disabled={currentIndex === stops.length - 1}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapContainer: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  mapContentContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100%',
  },
  header: {
    backgroundColor: '#2b6cb0',
    padding: 16,
    paddingTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    paddingRight: 12,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  stopName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  coordinates: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  progress: {
    fontSize: 12,
    color: '#999',
  },
  currentStopHeader: {
    padding: 12,
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  controls: {
    flexDirection: 'row',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    gap: 8,
    justifyContent: 'center',
  },
});
