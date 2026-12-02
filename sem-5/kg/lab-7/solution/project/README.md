# Лабораторная #7, вариант 2

```csharp
// ============================================================================
// ЛАБОРАТОРНАЯ РАБОТА № 7: ТУМАН И ПРОЗРАЧНОСТЬ (ВАРИАНТ 2)
// Состав модулей: RotationController, Primitives, SceneRenderer, MainForm
// ============================================================================

using System;
using System.Drawing;
using System.Windows.Forms;
using OpenTK;
using OpenTK.Graphics;
using OpenTK.Graphics.OpenGL;

namespace project
{
    // ========================================================================
    // 1. КОНТРОЛЛЕР ВРАЩЕНИЯ И АНИМАЦИИ (RotationController.cs)
    // ========================================================================
    /// <summary>
    /// Управляет углами поворота сцены с клавиатуры и авто-вращением объектов по таймеру.
    /// </summary>
    public class RotationController
    {
        private const float ManualStep = 5.0f; // Шаг ручного поворота камеры (в градусах)
        private const float TimerStep = 1.0f;  // Шаг орбитального вращения за тик таймера

        public float SceneAngleX { get; private set; } // Угол наклона сцены по оси X
        public float SceneAngleY { get; private set; } // Угол поворота сцены по оси Y
        public float OrbitAngle { get; private set; }  // Угол вращения объектов по орбите
        public bool IsAutoRotating { get; private set; } // Флаг активности авто-вращения

        public RotationController()
        {
            Reset();
        }

        /// <summary>
        /// Сброс углов поворота к начальным значениям.
        /// </summary>
        public void Reset()
        {
            SceneAngleX = 20.0f;
            SceneAngleY = 0.0f;
            OrbitAngle = 0.0f;
            IsAutoRotating = true;
        }

        /// <summary>
        /// Обработчик тика таймера: продвигает объекты по орбите.
        /// </summary>
        public void OnTimerTick()
        {
            if (!IsAutoRotating) return;
            OrbitAngle = NormalizeAngle(OrbitAngle + TimerStep);
        }

        /// <summary>
        /// Обработка нажатий клавиш клавиатуры.
        /// </summary>
        public bool HandleKeyDown(Keys keyCode)
        {
            switch (keyCode)
            {
                case Keys.Up:
                    SceneAngleX = NormalizeAngle(SceneAngleX - ManualStep);
                    return true;
                case Keys.Down:
                    SceneAngleX = NormalizeAngle(SceneAngleX + ManualStep);
                    return true;
                case Keys.Left:
                    SceneAngleY = NormalizeAngle(SceneAngleY - ManualStep);
                    return true;
                case Keys.Right:
                    SceneAngleY = NormalizeAngle(SceneAngleY + ManualStep);
                    return true;
                case Keys.Space: // Пробел — пауза / возобновление авто-вращения
                    IsAutoRotating = !IsAutoRotating;
                    return true;
                case Keys.R: // Сброс позиции
                    Reset();
                    return true;
                default:
                    return false;
            }
        }

        private static float NormalizeAngle(float angle)
        {
            angle %= 360.0f;
            return angle < 0.0f ? angle + 360.0f : angle;
        }
    }

    // ========================================================================
    // 2. ГЕОМЕТРИЧЕСКИЕ ПРИМИТИВЫ (Primitives.cs)
    // ========================================================================
    /// <summary>
    /// Содержит процедурную генерацию 3D-фигур (Октаэдр, Конус, Тор) с нормалями для освещения.
    /// </summary>
    public static class Primitives
    {
        /// <summary>
        /// Отрисовка правильного октаэдра (8 граней).
        /// </summary>
        public static void DrawOctahedron(float size)
        {
            // 6 вершин октаэдра в локальных координатах
            Vector3[] vertices = new Vector3[]
            {
                new Vector3(0, size, 0),
                new Vector3(0, -size, 0),
                new Vector3(size, 0, 0),
                new Vector3(0, 0, size),
                new Vector3(-size, 0, 0),
                new Vector3(0, 0, -size)
            };

            // Индексы вершин для 8 треугольных граней
            int[][] faces = new int[][]
            {
                new int[] { 0, 2, 3 }, new int[] { 0, 3, 4 },
                new int[] { 0, 4, 5 }, new int[] { 0, 5, 2 },
                new int[] { 1, 3, 2 }, new int[] { 1, 4, 3 },
                new int[] { 1, 5, 4 }, new int[] { 1, 2, 5 }
            };

            GL.Begin(PrimitiveType.Triangles);
            foreach (var face in faces)
            {
                Vector3 v0 = vertices[face[0]];
                Vector3 v1 = vertices[face[1]];
                Vector3 v2 = vertices[face[2]];

                // Расчет нормали к грани через векторное произведение для корректного освещения
                Vector3 normal = Vector3.Cross(v1 - v0, v2 - v0).Normalized();
                GL.Normal3(normal);

                GL.Vertex3(v0);
                GL.Vertex3(v1);
                GL.Vertex3(v2);
            }
            GL.End();
        }

        /// <summary>
        /// Отрисовка конуса с основанием в плоскости XZ.
        /// </summary>
        public static void DrawCone(float radius, float height, int segments)
        {
            float halfH = height / 2.0f;

            // 1. Нижнее основание конуса
            GL.Begin(PrimitiveType.TriangleFan);
            GL.Normal3(0, -1, 0); // Нормаль направлена вниз
            GL.Vertex3(0, -halfH, 0);
            for (int i = 0; i <= segments; i++)
            {
                double angle = i * 2.0 * Math.PI / segments;
                float x = (float)(radius * Math.Cos(angle));
                float z = (float)(radius * Math.Sin(angle));
                GL.Vertex3(x, -halfH, z);
            }
            GL.End();

            // 2. Боковая поверхность конуса
            GL.Begin(PrimitiveType.TriangleFan);
            GL.Vertex3(0, halfH, 0); // Вершина конуса
            for (int i = 0; i <= segments; i++)
            {
                double angle = i * 2.0 * Math.PI / segments;
                float x = (float)(radius * Math.Cos(angle));
                float z = (float)(radius * Math.Sin(angle));

                // Вычисление нормали для наклоненной боковой грани
                Vector3 sideVec = new Vector3(x, height, z);
                Vector3 normal = Vector3.Cross(sideVec, new Vector3(-z, 0, x)).Normalized();
                GL.Normal3(normal);

                GL.Vertex3(x, -halfH, z);
            }
            GL.End();
        }

        /// <summary>
        /// Отрисовка 3D тора (бублика).
        /// </summary>
        public static void DrawTorus(float mainRadius, float tubeRadius, int mainSegments, int tubeSegments)
        {
            for (int i = 0; i < mainSegments; i++)
            {
                double phi1 = i * 2.0 * Math.PI / mainSegments;
                double phi2 = (i + 1) * 2.0 * Math.PI / mainSegments;

                GL.Begin(PrimitiveType.QuadStrip);
                for (int j = 0; j <= tubeSegments; j++)
                {
                    double theta = j * 2.0 * Math.PI / tubeSegments;

                    float cosTheta = (float)Math.Cos(theta);
                    float sinTheta = (float)Math.Sin(theta);

                    // Первая точка сечения
                    float x1 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Cos(phi1));
                    float y1 = tubeRadius * sinTheta;
                    float z1 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Sin(phi1));
                    Vector3 n1 = new Vector3((float)(cosTheta * Math.Cos(phi1)), sinTheta, (float)(cosTheta * Math.Sin(phi1))).Normalized();
                    GL.Normal3(n1);
                    GL.Vertex3(x1, y1, z1);

                    // Вторая точка сечения (следующий сегмент основного кольца)
                    float x2 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Cos(phi2));
                    float y2 = tubeRadius * sinTheta;
                    float z2 = (float)((mainRadius + tubeRadius * cosTheta) * Math.Sin(phi2));
                    Vector3 n2 = new Vector3((float)(cosTheta * Math.Cos(phi2)), sinTheta, (float)(cosTheta * Math.Sin(phi2))).Normalized();
                    GL.Normal3(n2);
                    GL.Vertex3(x2, y2, z2);
                }
                GL.End();
            }
        }
    }

    // ========================================================================
    // 3. ОТРЕСОВЩИК СЦЕНЫ И НАСТРОЙКА ЭФФЕКТОВ (SceneRenderer.cs)
    // ========================================================================
    /// <summary>
    /// Конфигурирует OpenGL, освещение, туман, прозрачность и выводит объекты сцены.
    /// </summary>
    public class SceneRenderer
    {
        // ВАЖНО: Цвет фона и цвет тумана совпадают для максимальной реалистичности растворения
        private readonly Color4 _backgroundColor = new Color4(0.12f, 0.14f, 0.18f, 1.0f);

        /// <summary>
        /// Инициализация параметров контекста OpenGL при старте приложения.
        /// </summary>
        public void Initialize()
        {
            // 1. Установка цвета очистки кадра
            GL.ClearColor(_backgroundColor);

            // 2. Включение буфера глубины для правильного перекрытия поверхностей
            GL.Enable(EnableCap.DepthTest);
            GL.DepthFunc(DepthFunction.Less);

            // 3. Включение источника света для объемности фигур
            GL.Enable(EnableCap.Lighting);
            GL.Enable(EnableCap.Light0);
            GL.Enable(EnableCap.ColorMaterial);
            GL.ColorMaterial(MaterialFace.FrontAndBack, ColorMaterialParameter.AmbientAndDiffuse);

            float[] lightPosition = { 3.0f, 5.0f, 4.0f, 1.0f };
            float[] lightAmbient = { 0.3f, 0.3f, 0.3f, 1.0f };
            float[] lightDiffuse = { 0.8f, 0.8f, 0.8f, 1.0f };

            GL.Light(LightName.Light0, LightParameter.Position, lightPosition);
            GL.Light(LightName.Light0, LightParameter.Ambient, lightAmbient);
            GL.Light(LightName.Light0, LightParameter.Diffuse, lightDiffuse);

            // 4. Инициализация тумана
            SetupFog();
        }

        /// <summary>
        /// Настройка тумана GL_FOG по требованиям задания.
        /// </summary>
        private void SetupFog()
        {
            GL.Enable(EnableCap.Fog);
            GL.Fog(FogParameter.FogMode, (int)FogMode.Linear); // Линейный режим интенсивности f = (End - z) / (End - Start)

            // Цвет тумана равен цвету фона сцены
            float[] fogColor = { _backgroundColor.R, _backgroundColor.G, _backgroundColor.B, _backgroundColor.A };
            GL.Fog(FogParameter.FogColor, fogColor);

            // Параметры FogStart и FogEnd:
            // Сцена сдвинута на Z = -5.5. Радиус орбиты = 2.2.
            // Ближняя точка объекта: 5.5 - 2.2 = 3.3 (полностью виден).
            // Дальняя точка объекта: 5.5 + 2.2 = 7.7 (полностью погружен в туман).
            GL.Fog(FogParameter.FogStart, 3.5f);
            GL.Fog(FogParameter.FogEnd, 7.5f);
        }

        /// <summary>
        /// Обновление матрицы проекции при изменении размера окна GLControl.
        /// </summary>
        public void UpdateProjection(int width, int height)
        {
            if (height <= 0) height = 1;

            GL.Viewport(0, 0, width, height);
            double aspectRatio = (double)width / height;

            GL.MatrixMode(MatrixMode.Projection);
            GL.LoadIdentity();

            Matrix4 perspective = Matrix4.CreatePerspectiveFieldOfView(
                MathHelper.DegreesToRadians(45.0f),
                (float)aspectRatio,
                0.1f,
                50.0f
            );
            GL.LoadMatrix(ref perspective);

            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();
        }

        /// <summary>
        /// Основной цикл рендеринга кадра.
        /// </summary>
        public void Render(RotationController controller)
        {
            GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit);
            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();

            GL.PushMatrix();

            // Позиционируем всю сцену перед камерой
            GL.Translate(0.0f, 0.0f, -5.5f);
            GL.Rotate(controller.SceneAngleX, 1.0f, 0.0f, 0.0f);
            GL.Rotate(controller.SceneAngleY, 0.0f, 1.0f, 0.0f);

            // Сначала рендерим ВСЕ непрозрачные объекты!
            RenderOpaqueObjects(controller.OrbitAngle);

            // В последнюю очередь рендерим полупрозрачные объекты с включенным смешиванием (Blend)
            RenderTransparentObjects();

            GL.PopMatrix();
        }

        /// <summary>
        /// Отрисовка непрозрачных вращающихся объектов (Октаэдр и Конус).
        /// </summary>
        private static void RenderOpaqueObjects(float orbitAngle)
        {
            GL.Disable(EnableCap.Blend); // Прозрачность отключена для непрозрачной геометрии

            float orbitRadius = 2.2f;

            // 1. Октаэдр (красно-оранжевый) на орбите
            GL.PushMatrix();
            GL.Rotate(orbitAngle, 0.0f, 1.0f, 0.0f); // Поворот по орбите
            GL.Translate(orbitRadius, 0.0f, 0.0f);  // Смещение на радиус орбиты
            GL.Rotate(orbitAngle * 2.0f, 1.0f, 1.0f, 0.0f); // Собственное вращение
            GL.Color4(0.9f, 0.3f, 0.2f, 1.0f);      // Непрозрачный цвет (Alpha = 1.0)
            Primitives.DrawOctahedron(0.5f);
            GL.PopMatrix();

            // 2. Конус (голубой) на противоположной стороне орбиты (+180 градусов)
            GL.PushMatrix();
            GL.Rotate(orbitAngle + 180.0f, 0.0f, 1.0f, 0.0f);
            GL.Translate(orbitRadius, 0.0f, 0.0f);
            GL.Rotate(orbitAngle * 1.5f, 0.0f, 1.0f, 1.0f);
            GL.Color4(0.2f, 0.7f, 0.9f, 1.0f);      // Непрозрачный цвет (Alpha = 1.0)
            Primitives.DrawCone(0.5f, 1.0f, 24);
            GL.PopMatrix();
        }

        /// <summary>
        /// Отрисовка полупрозрачного центрального объекта (Тор).
        /// </summary>
        private static void RenderTransparentObjects()
        {
            // Включаем режим прозрачности/смешивания цветов
            GL.Enable(EnableCap.Blend);
            GL.BlendFunc(BlendingFactor.SrcAlpha, BlendingFactor.OneMinusSrcAlpha);

            // Отрисовка Тора в центре сцены (зеленоватый, полупрозрачный)
            GL.PushMatrix();
            GL.Rotate(90.0f, 1.0f, 0.0f, 0.0f);
            GL.Color4(0.4f, 0.8f, 0.4f, 0.45f); // Alpha = 0.45 дает 45% непрозрачности
            Primitives.DrawTorus(1.1f, 0.35f, 32, 16);
            GL.PopMatrix();

            GL.Disable(EnableCap.Blend); // Выключаем смешивание после отрисовки
        }
    }

    // ========================================================================
    // 4. ГЛАВНАЯ ФОРМА ПРИЛОЖЕНИЯ (MainForm.cs)
    // ========================================================================
    /// <summary>
    /// Оконная форма WinForms, связывающая OpenTK GLControl, контроллер и рендерер.
    /// </summary>
    public partial class MainForm : Form
    {
        private readonly SceneRenderer _renderer;
        private readonly RotationController _controller;
        private readonly Timer _animationTimer;

        public MainForm()
        {
            InitializeComponent();

            _renderer = new SceneRenderer();
            _controller = new RotationController();

            // Таймер для плавного перерисовывания кадра (50 FPS при интервале 20мс)
            _animationTimer = new Timer();
            _animationTimer.Interval = 20;
            _animationTimer.Tick += AnimationTimer_Tick;

            // Привязка событий элемента GLControl и формы
            glControl.Load += GlControl_Load;
            glControl.Resize += GlControl_Resize;
            glControl.Paint += GlControl_Paint;
            glControl.PreviewKeyDown += GlControl_PreviewKeyDown;
            KeyDown += MainForm_KeyDown;
            FormClosing += MainForm_FormClosing;
        }

        private void GlControl_Load(object sender, EventArgs e)
        {
            glControl.MakeCurrent();
            _renderer.Initialize();
            _renderer.UpdateProjection(glControl.Width, glControl.Height);
            _animationTimer.Start();
        }

        private void GlControl_Resize(object sender, EventArgs e)
        {
            if (!glControl.IsHandleCreated) return;

            glControl.MakeCurrent();
            _renderer.UpdateProjection(glControl.Width, glControl.Height);
            glControl.Invalidate();
        }

        private void GlControl_Paint(object sender, PaintEventArgs e)
        {
            if (!glControl.IsHandleCreated) return;

            glControl.MakeCurrent();
            _renderer.Render(_controller);
            glControl.SwapBuffers();
        }

        private void AnimationTimer_Tick(object sender, EventArgs e)
        {
            _controller.OnTimerTick();
            glControl.Invalidate(); // Запрос на перерисовку кадра
        }

        private void GlControl_PreviewKeyDown(object sender, PreviewKeyDownEventArgs e)
        {
            // Разрешаем обработку стрелок на клавиатуре в WinForms
            if (e.KeyCode == Keys.Up || e.KeyCode == Keys.Down ||
                e.KeyCode == Keys.Left || e.KeyCode == Keys.Right)
            {
                e.IsInputKey = true;
            }
        }

        private void MainForm_KeyDown(object sender, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape)
            {
                Application.Exit();
                return;
            }

            if (_controller.HandleKeyDown(e.KeyCode))
            {
                glControl.Invalidate();
            }
        }

        private void MainForm_FormClosing(object sender, FormClosingEventArgs e)
        {
            _animationTimer.Stop();
            _animationTimer.Dispose();
        }
    }
}
```
