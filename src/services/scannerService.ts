/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Servicio de escaneo de códigos de barras para ¿A cómo está?: Escáner.
 * Combina la API nativa BarcodeDetector (cuando está disponible en navegadores modernos)
 * con la librería de respaldo html5-qrcode para compatibilidad universal en Android e iOS.
 * Soporta específicamente formatos EAN-13, EAN-8 y UPC-A.
 */

import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

export interface ScannerStatus {
  isScanning: boolean;
  motorUtilizado: 'BarcodeDetector' | 'html5-qrcode' | null;
  error: string | null;
}

export type OnBarcodeDetected = (codigo: string, formato?: string) => void;

/**
 * Verifica si el navegador soporta de forma nativa la Web API BarcodeDetector con los formatos requeridos.
 */
export async function verificarSoporteBarcodeDetector(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!('BarcodeDetector' in window)) return false;

  try {
    const BarcodeDetectorClass = (window as any).BarcodeDetector;
    const formatosSoportados: string[] = await BarcodeDetectorClass.getSupportedFormats();
    return (
      formatosSoportados.includes('ean_13') ||
      formatosSoportados.includes('ean_8') ||
      formatosSoportados.includes('upc_a')
    );
  } catch {
    return false;
  }
}

export class ScannerController {
  private html5QrCode: Html5Qrcode | null = null;
  private videoStream: MediaStream | null = null;
  private animationFrameId: number | null = null;
  private isRunning = false;
  private motorActivo: 'BarcodeDetector' | 'html5-qrcode' | null = null;

  /**
   * Inicia el escáner sobre el contenedor DOM especificado.
   */
  async iniciar(
    elementId: string,
    onDetected: OnBarcodeDetected,
    onError?: (error: Error) => void
  ): Promise<'BarcodeDetector' | 'html5-qrcode'> {
    if (this.isRunning) {
      await this.detener();
    }

    const tieneBarcodeDetector = await verificarSoporteBarcodeDetector();

    // INTENTO 1: API nativa BarcodeDetector
    if (tieneBarcodeDetector) {
      try {
        const exitoso = await this.iniciarConBarcodeDetector(elementId, onDetected);
        if (exitoso) {
          this.isRunning = true;
          this.motorActivo = 'BarcodeDetector';
          return 'BarcodeDetector';
        }
      } catch (err) {
        console.warn('[scannerService] BarcodeDetector nativo falló, alternando a html5-qrcode:', err);
      }
    }

    // INTENTO 2: Librería de respaldo html5-qrcode
    try {
      await this.iniciarConHtml5Qrcode(elementId, onDetected);
      this.isRunning = true;
      this.motorActivo = 'html5-qrcode';
      return 'html5-qrcode';
    } catch (err: any) {
      this.isRunning = false;
      this.motorActivo = null;
      const errorMsg =
        err?.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado. Por favor, autoriza el acceso a la cámara en los ajustes de tu navegador.'
          : err?.message || 'No fue posible acceder a la cámara del dispositivo.';
      const scannerError = new Error(errorMsg);
      if (onError) onError(scannerError);
      throw scannerError;
    }
  }

  /**
   * Detiene la captura de la cámara y libera recursos del hardware.
   */
  async detener(): Promise<void> {
    this.isRunning = false;

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.videoStream) {
      this.videoStream.getTracks().forEach((track) => track.stop());
      this.videoStream = null;
    }

    if (this.html5QrCode) {
      try {
        if (this.html5QrCode.isScanning) {
          await this.html5QrCode.stop();
        }
        await this.html5QrCode.clear();
      } catch (e) {
        // Ignorar errores al limpiar
      }
      this.html5QrCode = null;
    }

    this.motorActivo = null;
  }

  get activo(): boolean {
    return this.isRunning;
  }

  get motor(): 'BarcodeDetector' | 'html5-qrcode' | null {
    return this.motorActivo;
  }

  /**
   * Implementación de captura con la API BarcodeDetector
   */
  private async iniciarConBarcodeDetector(
    elementId: string,
    onDetected: OnBarcodeDetected
  ): Promise<boolean> {
    const contenedor = document.getElementById(elementId);
    if (!contenedor) return false;

    contenedor.innerHTML = '';
    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.style.width = '100%';
    video.style.height = '100%';
    video.style.objectFit = 'cover';
    contenedor.appendChild(video);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });

    this.videoStream = stream;
    video.srcObject = stream;
    await video.play();

    const BarcodeDetectorClass = (window as any).BarcodeDetector;
    const detector = new BarcodeDetectorClass({
      formats: ['ean_13', 'ean_8', 'upc_a'],
    });

    let ultimoCodigoDetectado = '';
    let ultimoMomento = 0;

    const procesarFrame = async () => {
      if (!this.isRunning) return;

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        try {
          const barcodes = await detector.detect(video);
          if (barcodes && barcodes.length > 0) {
            const primero = barcodes[0];
            const codigo = primero.rawValue;
            const ahora = Date.now();

            // Antirrebote de 2 segundos para el mismo código
            if (codigo && (codigo !== ultimoCodigoDetectado || ahora - ultimoMomento > 2000)) {
              ultimoCodigoDetectado = codigo;
              ultimoMomento = ahora;
              onDetected(codigo, primero.format);
            }
          }
        } catch {
          // Frame no procesable
        }
      }

      if (this.isRunning) {
        this.animationFrameId = requestAnimationFrame(procesarFrame);
      }
    };

    this.animationFrameId = requestAnimationFrame(procesarFrame);
    return true;
  }

  /**
   * Implementación de captura con html5-qrcode
   */
  private async iniciarConHtml5Qrcode(
    elementId: string,
    onDetected: OnBarcodeDetected
  ): Promise<void> {
    // Configuración estricta de formatos: EAN_13, EAN_8 y UPC_A
    const formatos = [
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.UPC_A,
    ];

    this.html5QrCode = new Html5Qrcode(elementId, {
      formatsToSupport: formatos,
      verbose: false,
    });

    let ultimoCodigo = '';
    let ultimoMomento = 0;

    await this.html5QrCode.start(
      { facingMode: 'environment' },
      {
        fps: 15,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
          return {
            width: Math.floor(minEdge * 0.85),
            height: Math.floor(minEdge * 0.55), // Rectángulo horizontal ideal para códigos de barras
          };
        },
        aspectRatio: 1.0,
      },
      (decodedText, decodedResult) => {
        const ahora = Date.now();
        if (decodedText && (decodedText !== ultimoCodigo || ahora - ultimoMomento > 2000)) {
          ultimoCodigo = decodedText;
          ultimoMomento = ahora;
          onDetected(decodedText, decodedResult?.result?.format?.formatName);
        }
      },
      () => {
        // Callback para frames sin detección (silencioso)
      }
    );
  }
}
