import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlobalStore } from '../GlobalStore';
import { API_BASE_URL } from '../config';

export default function HistoryScreen({ navigation }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const fetchHistory = useCallback(async () => {
    setRefreshing(true);
    const userId = GlobalStore.userId || 'user_1';
    try {
      const res = await fetch(`${API_BASE_URL}/api/history/${userId}`);
      const data = await res.json();
      let mergedHistory = data.history || [];

      try {
        const pendingSentStr = await AsyncStorage.getItem('pending_offline_txns');
        if (pendingSentStr) {
          const pendingSent = JSON.parse(pendingSentStr);
          if (Array.isArray(pendingSent)) {
            const mappedSent = pendingSent.map(tx => ({
              id: 'pending_sent_' + (tx.nonce || Math.random()),
              type: 'OFFLINE_PENDING',
              amount: tx.amount || 0,
              payerId: tx.payerId || 'unknown',
              payeeId: tx.payeeId || tx.payeeName || 'unknown',
              timestamp: tx.timestamp || new Date().toISOString()
            }));
            mergedHistory = [...mergedHistory, ...mappedSent];
          }
        }

        const pendingReceivedStr = await AsyncStorage.getItem('pending_received_txns');
        if (pendingReceivedStr) {
          const pendingReceived = JSON.parse(pendingReceivedStr);
          if (Array.isArray(pendingReceived)) {
            const mappedReceived = pendingReceived.map(tx => ({
              id: 'pending_rec_' + (tx.nonce || Math.random()),
              type: 'OFFLINE_PENDING',
              amount: tx.amount || 0,
              payerId: tx.payerId || tx.payerName || 'unknown',
              payeeId: tx.payeeId || 'unknown',
              timestamp: tx.timestamp || new Date().toISOString()
            }));
            mergedHistory = [...mergedHistory, ...mappedReceived];
          }
        }
      } catch (e) {
        console.error('Error loading pending history', e);
      }

      mergedHistory.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setHistory(mergedHistory);
    } catch (e) {
      console.error(e);
      setHistory([
        { id: 'demo_1', type: 'ONLINE', amount: 500, payerId: 'user_1', payeeId: 'user_2', timestamp: '2026-03-19T10:30:00' }
      ]);
    }
    setRefreshing(false);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchHistory();
    }, [fetchHistory])
  );

  const getTypeLabel = (type) => {
    switch(type) {
      case 'ONLINE': return '🌐 Online';
      case 'OFFLINE_BLE_SYNC': return '📡 Bluetooth';
      case 'OFFLINE_PENDING': return '⏳ Pending Offline';
      case 'SMS_FALLBACK': return '📱 SMS';
      default: return type;
    }
  };

  const isSent = (item) => {
    const pId = item.payerId || item.payerid;
    return pId === GlobalStore.userId || pId === 'user_1';
  };

  const formatDate = (ts) => {
    try {
      const d = new Date(ts);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ' • ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase();
    } catch(e) {
      return ts;
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={{ color: '#888', marginTop: 15 }}>Loading transactions...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
        <Text style={styles.title}>History</Text>
        <TouchableOpacity onPress={fetchHistory} style={{ padding: 8, backgroundColor: '#1C1F26', borderRadius: 8 }}>
          <Text style={{ color: '#007AFF' }}>Refresh</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.subtitle}>{history.length} transactions • ID: {GlobalStore.userId || 'user_1'}</Text>
      
      {history.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📜</Text>
          <Text style={styles.emptyText}>No transactions yet</Text>
        </View>
      ) : (
        <FlatList 
          data={history}
          keyExtractor={item => item.id}
          renderItem={({item}) => {
            const sent = isSent(item);
            return (
              <View style={styles.card}>
                <View style={styles.cardLeft}>
                  <Text style={styles.cardIcon}>{sent ? '⬆️' : '⬇️'}</Text>
                </View>
                <View style={styles.cardCenter}>
                  <Text style={styles.cardTitle}>
                    {sent 
                      ? `To: ${item.payeename || item.payeephone || item.payeeId || item.payeeid}` 
                      : `From: ${item.payername || item.payerphone || item.payerId || item.payerid}`}
                  </Text>
                  <Text style={styles.cardSubtitle}>{getTypeLabel(item.type)} • {formatDate(item.timestamp)}</Text>
                </View>
                <Text style={[styles.amount, { color: sent ? '#FF3C3C' : '#00FFA3' }]}>
                  {sent ? '-' : '+'}₹{item.amount}
                </Text>
              </View>
            );
          }}
        />
      )}

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backButtonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F1115', padding: 20, paddingTop: 50 },
  title: { fontSize: 32, fontWeight: 'bold', color: 'white', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#888', marginBottom: 20 },
  card: { backgroundColor: '#1C1F26', padding: 15, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  cardLeft: { marginRight: 12, backgroundColor: '#3b5f75', padding: 8, borderRadius: 8 },
  cardIcon: { fontSize: 24 },
  cardCenter: { flex: 1 },
  cardTitle: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  cardSubtitle: { color: '#888', fontSize: 12, marginTop: 4 },
  amount: { fontSize: 18, fontWeight: 'bold' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyIcon: { fontSize: 50, marginBottom: 15 },
  emptyText: { color: '#888', fontSize: 16 },
  backButton: { padding: 18, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  backButtonText: { color: '#888', fontSize: 16, fontWeight: 'bold' },
});
