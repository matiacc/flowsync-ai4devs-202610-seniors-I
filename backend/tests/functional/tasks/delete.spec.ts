import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * `DELETE /api/v1/tasks/:id`. La spec viva todavía no tiene un requisito de
 * borrado: lo que se comprueba sale de RF-12 y de la historia E2-10.
 */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function cuenta(email: string) {
    return User.create({ fullName: 'Ada Lovelace', email, password: 'secreto123' })
  }

  async function tareaDe(user: User) {
    return Task.create({ title: 'Revisar el informe', status: 'pending', assigneeId: user.id })
  }

  test('borra una tarea ajena y responde 204 sin cuerpo', async ({ client, assert }) => {
    const task = await tareaDe(await cuenta('ada@example.com'))
    const otra = await cuenta('grace@example.com')
    const token = await User.accessTokens.create(otra)

    const respuesta = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token.value!.release()}`)

    respuesta.assertStatus(204)
    assert.equal(respuesta.text(), '')
    assert.isNull(await Task.find(task.id))
  })

  test('borrar una tarea que ya no existe responde 404', async ({ client }) => {
    const user = await cuenta('ada@example.com')
    const token = await User.accessTokens.create(user)
    const task = await tareaDe(user)
    await task.delete()

    const respuesta = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token.value!.release()}`)

    respuesta.assertStatus(404)
  })

  test('sin sesión responde 401 y no borra nada', async ({ client, assert }) => {
    const task = await tareaDe(await cuenta('ada@example.com'))

    const respuesta = await client.delete(`/api/v1/tasks/${task.id}`)

    respuesta.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
