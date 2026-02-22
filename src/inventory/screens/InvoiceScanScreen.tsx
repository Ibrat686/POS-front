import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  Alert, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { z } from 'zod';
import { apiPost } from '@/api/client';
import { useShiftStore } from '@/store/shiftStore';
import { generateIdempotencyKey } from '@/utils/idempotency';

// ─── Zod schema for AI invoice parse response ─────────────────────────────────

const InvoiceItemSchema = z.object({
  name: z.string(),
  sku: z.string().optional(),
  qty: z.number().positive(),
  unitPrice: z.number().min(0),
});

const InvoiceParseSchema = z.object({
  items: z.array(InvoiceItemSchema).min(1),
  supplierName: z.string().optional(),
  invoiceDate: z.string().optional(),
  totalAmount: z.number().optional(),
});

type ParsedInvoice = z.infer<typeof InvoiceParseSchema>;
type ParsedItem = z.infer<typeof InvoiceItemSchema>;

interface Props {
  navigation: { goBack: () => void };
}

export function InvoiceScanScreen({ navigation }: Props) {
  const { activeBranchId } = useShiftStore();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [parsedInvoice, setParsedInvoice] = useState<ParsedInvoice | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [isReceiving, setIsReceiving] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      // Compress image before upload
      const compressed = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1200 } }],
        { compress: 0.75, format: ImageManipulator.SaveFormat.JPEG },
      );
      setImageUri(compressed.uri);
      setParsedInvoice(null);
    }
  };

  const parseInvoice = async () => {
    if (!imageUri) return;
    setIsParsing(true);

    try {
      // Read as base64
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const raw = await apiPost<unknown>('/ai/invoice/parse', {
        imageBase64: base64,
        mimeType: 'image/jpeg',
      });

      // Validate response
      const parsed = InvoiceParseSchema.safeParse(raw);
      if (!parsed.success) {
        Alert.alert('Parse Error', 'AI returned unexpected format. Please try again.');
        return;
      }

      setParsedInvoice(parsed.data);
    } catch (e) {
      Alert.alert('Failed', 'Could not parse invoice. Check connection and try again.');
    } finally {
      setIsParsing(false);
    }
  };

  const confirmReceive = async () => {
    if (!parsedInvoice || !activeBranchId) return;
    setIsReceiving(true);

    try {
      const key = generateIdempotencyKey();
      await apiPost(
        '/inventory/receive-from-ai',
        {
          branchId: activeBranchId,
          items: parsedInvoice.items,
          supplierName: parsedInvoice.supplierName,
          invoiceDate: parsedInvoice.invoiceDate,
        },
        key,
      );
      Alert.alert('✅ Stock Received', 'Inventory updated from invoice.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Failed', (e as Error).message);
    } finally {
      setIsReceiving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={navigation.goBack}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Scan Invoice</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Camera section */}
        <TouchableOpacity style={styles.cameraBox} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
          ) : (
            <View style={styles.cameraPlaceholder}>
              <Text style={styles.cameraIcon}>📷</Text>
              <Text style={styles.cameraText}>Tap to capture invoice</Text>
              <Text style={styles.cameraSub}>or pick from gallery</Text>
            </View>
          )}
        </TouchableOpacity>

        {imageUri && !parsedInvoice && (
          <TouchableOpacity
            style={[styles.parseBtn, isParsing && styles.btnDisabled]}
            onPress={parseInvoice}
            disabled={isParsing}
          >
            {isParsing ? (
              <View style={styles.row}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.parseBtnText}>AI Parsing...</Text>
              </View>
            ) : (
              <Text style={styles.parseBtnText}>🤖 Parse with AI</Text>
            )}
          </TouchableOpacity>
        )}

        {/* Preview parsed invoice */}
        {parsedInvoice && (
          <View style={styles.invoiceCard}>
            <Text style={styles.invoiceTitle}>Parsed Invoice</Text>
            {parsedInvoice.supplierName && (
              <Text style={styles.invoiceMeta}>Supplier: {parsedInvoice.supplierName}</Text>
            )}
            {parsedInvoice.invoiceDate && (
              <Text style={styles.invoiceMeta}>Date: {parsedInvoice.invoiceDate}</Text>
            )}

            <View style={styles.itemsTable}>
              <View style={styles.tableHeader}>
                <Text style={[styles.tableCell, styles.tableHeaderText, { flex: 2 }]}>Product</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Qty</Text>
                <Text style={[styles.tableCell, styles.tableHeaderText]}>Price</Text>
              </View>
              {parsedInvoice.items.map((item: ParsedItem, i: number) => (
                <View key={i} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 2 }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.tableCell}>{item.qty}</Text>
                  <Text style={styles.tableCell}>${item.unitPrice.toFixed(2)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.rescanBtn} onPress={() => { setParsedInvoice(null); setImageUri(null); }}>
                <Text style={styles.rescanBtnText}>Rescan</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmBtn, isReceiving && styles.btnDisabled]}
                onPress={confirmReceive}
                disabled={isReceiving}
              >
                {isReceiving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Receive Stock</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  back: { fontSize: 15, color: '#1a56db', fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', color: '#111827' },
  scroll: { padding: 20, gap: 16 },
  cameraBox: {
    height: 240, backgroundColor: '#f3f4f6', borderRadius: 16,
    overflow: 'hidden', borderWidth: 2, borderColor: '#e5e7eb', borderStyle: 'dashed',
  },
  cameraPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  cameraIcon: { fontSize: 48 },
  cameraText: { fontSize: 15, fontWeight: '600', color: '#374151' },
  cameraSub: { fontSize: 12, color: '#9ca3af' },
  previewImg: { width: '100%', height: '100%' },
  parseBtn: {
    height: 52, backgroundColor: '#7c3aed', borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  parseBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  btnDisabled: { opacity: 0.6 },
  invoiceCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, gap: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  invoiceTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  invoiceMeta: { fontSize: 13, color: '#6b7280' },
  itemsTable: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f9fafb', padding: 10 },
  tableHeaderText: { fontWeight: '700', color: '#374151' },
  tableRow: { flexDirection: 'row', padding: 10, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  tableCell: { flex: 1, fontSize: 12, color: '#374151' },
  btnRow: { flexDirection: 'row', gap: 10 },
  rescanBtn: { flex: 1, height: 48, backgroundColor: '#f3f4f6', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  rescanBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  confirmBtn: { flex: 2, height: 48, backgroundColor: '#16a34a', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  confirmBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
