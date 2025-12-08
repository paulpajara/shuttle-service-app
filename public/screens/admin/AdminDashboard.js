import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Dimensions,
} from 'react-native';


const { width } = Dimensions.get('window');


const SIDEBAR_WIDTH = Math.min(260, Math.round(width * 0.22));


const sections = [
    { key: 'routes', title: 'Route Management', subtitle: 'Manage All Transportation Routes and Stops', action: '+ Add New Route' },
    { key: 'trips', title: 'Trip Management', subtitle: 'Create and Manage Shuttle Trips', action: '+ Create Trip' },
    { key: 'users', title: 'User Management', subtitle: 'Manage System Users', action: null },
    { key: 'applications', title: 'Driver Applications', subtitle: 'Manage Driver Applications', action: null },
];


export default function AdminDashboard() {
    const [selected, setSelected] = useState('routes');


    const current = sections.find(s => s.key === selected) || sections[0];


    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.sidebar}>
                <Text style={styles.brand}>Admin Dashboard</Text>
                <View style={styles.navList}>
                    {sections.map(s => (
                        <TouchableOpacity
                            key={s.key}
                            style={[styles.navItem, selected === s.key && styles.navItemActive]}
                            onPress={() => setSelected(s.key)}
                        >
                            <Text style={[styles.navText, selected === s.key && styles.navTextActive]}>{s.title}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>


            <View style={styles.contentWrap}>
                <View style={styles.headerBar}>
                    <View>
                        <Text style={styles.pageTitle}>{current.title}</Text>
                        <Text style={styles.pageSubtitle}>{current.subtitle}</Text>
                    </View>


                    {current.action ? (
                        <TouchableOpacity style={styles.actionButton} onPress={() => { /* placeholder */ }}>
                            <Text style={styles.actionButtonText}>{current.action}</Text>
                        </TouchableOpacity>
                    ) : null}
                </View>


                <ScrollView contentContainerStyle={styles.mainArea}>
                    <View style={styles.searchPlaceholder} />
                    <View style={styles.panelArea}>
                        {/* Empty panel area - add cards or lists here per section */}
                    </View>
                </ScrollView>
            </View>
        </SafeAreaView>
    );
}


const styles = StyleSheet.create({
    container: { flex: 1, flexDirection: 'row' },
    sidebar: { width: SIDEBAR_WIDTH, backgroundColor: '#007bff', paddingVertical: 18, paddingHorizontal: 12 },
    brand: { color: '#fff', fontWeight: '700', marginBottom: 18 },
    navList: { marginTop: 8 },
    navItem: { paddingVertical: 10 },
    navItemActive: {},
    navText: { color: '#e6f2ff' },
    navTextActive: { color: '#fff', fontWeight: '600' },
    contentWrap: { flex: 1, backgroundColor: '#f5f5f5' },
    headerBar: { height: 72, backgroundColor: '#fff', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#eee' },
    pageTitle: { fontSize: 18, fontWeight: '600' },
    pageSubtitle: { fontSize: 12, color: '#666' },
    actionButton: { backgroundColor: '#1e90ff', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 6 },
    actionButtonText: { color: '#fff', fontWeight: '600' },
    mainArea: { padding: 18, minHeight: 400 },
    searchPlaceholder: { height: 46, backgroundColor: '#fff', borderRadius: 8, marginBottom: 18, width: '80%', elevation: 1 },
    panelArea: { backgroundColor: '#e9e9e9', flex: 1, minHeight: 300, borderRadius: 6, padding: 12 },
});