import test from 'node:test'
import assert from 'node:assert/strict'
import { createFileDragCoordinator } from '../src/features/protocolos/components/file-drag-coordinator.ts'

function createMockTarget() {
  const listeners = new Map()
  return {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type).add(listener)
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener)
      if (listeners.get(type)?.size === 0) listeners.delete(type)
    },
    emit(type, types = []) {
      let prevented = false
      const event = {
        dataTransfer: types === null ? null : { types },
        preventDefault() {
          prevented = true
        },
      }
      for (const listener of listeners.get(type) ?? []) {
        listener(event)
      }
      return prevented
    },
    listenerCount(type) {
      return type ? (listeners.get(type)?.size ?? 0) : listeners.size
    },
  }
}

test('no adjunta listeners ni activa spotlight sin zonas registradas', () => {
  const target = createMockTarget()
  const coordinator = createFileDragCoordinator(target)

  assert.equal(coordinator.getSnapshot(), false)
  assert.equal(coordinator.getServerSnapshot(), false)
  assert.equal(target.listenerCount(), 0)

  target.emit('dragenter', ['Files'])
  assert.equal(coordinator.getSnapshot(), false)
})

test('activa spotlight solo con zonas activas y arrastre de archivos', () => {
  const target = createMockTarget()
  const coordinator = createFileDragCoordinator(target)
  const notifications = []
  const unsubscribe = coordinator.subscribe(() => notifications.push(coordinator.getSnapshot()))

  const unregister = coordinator.registerDropZone()
  assert.equal(target.listenerCount('dragenter'), 1)
  assert.equal(target.listenerCount('dragleave'), 1)
  assert.equal(target.listenerCount('dragover'), 1)
  assert.equal(target.listenerCount('drop'), 1)
  assert.equal(target.listenerCount('dragend'), 1)

  // Arrastre de texto no activa spotlight ni previene dragover.
  target.emit('dragenter', ['text/plain'])
  assert.equal(coordinator.getSnapshot(), false)
  assert.equal(target.emit('dragover', ['text/plain']), false)

  // Arrastre de archivos activa spotlight y respeta profundidad anidada.
  target.emit('dragenter', ['Files'])
  assert.equal(coordinator.getSnapshot(), true)
  target.emit('dragenter', ['Files'])
  target.emit('dragleave')
  assert.equal(coordinator.getSnapshot(), true)
  assert.equal(target.emit('dragover', ['Files']), true)

  target.emit('dragleave')
  assert.equal(coordinator.getSnapshot(), false)
  assert.deepEqual(notifications, [true, false])

  unsubscribe()
  unregister()
  assert.equal(target.listenerCount(), 0)
})

test('drop y dragend reinician el spotlight y drop previene apertura de archivos', () => {
  const target = createMockTarget()
  const coordinator = createFileDragCoordinator(target)
  const unregister = coordinator.registerDropZone()

  target.emit('dragenter', ['Files'])
  assert.equal(coordinator.getSnapshot(), true)
  assert.equal(target.emit('drop', ['Files']), true)
  assert.equal(coordinator.getSnapshot(), false)

  target.emit('dragenter', ['Files'])
  assert.equal(coordinator.getSnapshot(), true)
  target.emit('dragend')
  assert.equal(coordinator.getSnapshot(), false)

  unregister()
})

test('vuelve a false y limpia listeners al quedar en cero zonas aunque siga el arrastre', () => {
  const target = createMockTarget()
  const coordinator = createFileDragCoordinator(target)
  const notifications = []
  coordinator.subscribe(() => notifications.push(coordinator.getSnapshot()))

  const unregisterFirst = coordinator.registerDropZone()
  const unregisterSecond = coordinator.registerDropZone()

  target.emit('dragenter', ['Files'])
  assert.equal(coordinator.getSnapshot(), true)

  // Desregistrar una de dos zonas mantiene el spotlight activo.
  unregisterFirst()
  // Llamar dos veces el mismo unregister no descuenta dos veces.
  unregisterFirst()
  assert.equal(coordinator.getSnapshot(), true)
  assert.equal(target.listenerCount('dragenter'), 1)

  // Al quedar en cero zonas, apaga el spotlight y retira todos los listeners.
  unregisterSecond()
  assert.equal(coordinator.getSnapshot(), false)
  assert.equal(target.listenerCount(), 0)
  assert.deepEqual(notifications, [true, false])

  // Un registro posterior empieza con profundidad limpia en false.
  const unregisterThird = coordinator.registerDropZone()
  assert.equal(coordinator.getSnapshot(), false)
  unregisterThird()
})

test('funciona de forma segura sin window (SSR)', () => {
  const coordinator = createFileDragCoordinator(undefined)
  const unregister = coordinator.registerDropZone()
  assert.equal(coordinator.getSnapshot(), false)
  assert.equal(coordinator.getServerSnapshot(), false)
  unregister()
  assert.equal(coordinator.getSnapshot(), false)
})
